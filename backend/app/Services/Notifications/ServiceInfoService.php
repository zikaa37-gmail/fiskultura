<?php

namespace App\Services\Notifications;

use App\Mail\ServiceInfoMail;
use App\Models\Institution;
use App\Models\News;
use App\Models\NotificationLog;
use App\Models\ServiceDelivery;
use App\Models\User;
use App\Services\Inbox;
use App\Services\SchoolEmailFinder;
use App\Support\SerbianText;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Throwable;

class ServiceInfoService
{
    private const RESERVED_PER_HOUR = 10;

    private const QUEUE_WINDOW_DAYS = 3;

    public function __construct(private readonly Inbox $inbox, private readonly SchoolEmailFinder $finder) {}

    public function run(?Carbon $now = null): array
    {
        $now ??= now();
        $queued = 0;
        News::visible()
            ->whereIn('category', News::SERVICE_CATEGORIES)
            ->whereNull('service_queued_at')
            ->where('published_at', '>=', $now->copy()->subDays(self::QUEUE_WINDOW_DAYS))
            ->orderBy('published_at')
            ->get()
            ->each(function (News $news) use (&$queued) {
                $queued += $this->queue($news);
            });

        return ['queued' => $queued, 'sent' => $this->deliver($now)];
    }

    public function queue(News $news): int
    {
        $rows = [];
        foreach ($this->users($news) as $user) {
            $rows[mb_strtolower($user->email)] = ['kind' => ServiceDelivery::USER, 'user_id' => $user->id, 'institution_id' => null];
        }
        if (config('notifications.school_mailing')) {
            foreach ($this->schools($news) as $institution) {
                $email = $this->finder->pick(preg_split('/[\s,;]+/', (string) $institution->email) ?: []);
                if ($email && ! isset($rows[$email])) {
                    $rows[$email] = ['kind' => ServiceDelivery::SCHOOL, 'user_id' => null, 'institution_id' => $institution->id];
                }
            }
        }

        $insert = [];
        foreach ($rows as $email => $row) {
            $insert[] = [...$row, 'news_id' => $news->id, 'email' => $email, 'status' => ServiceDelivery::PENDING];
        }
        foreach (array_chunk($insert, 500) as $chunk) {
            ServiceDelivery::insertOrIgnore($chunk);
        }
        $news->forceFill(['service_queued_at' => now()])->save();

        return count($insert);
    }

    public function users(News $news): Collection
    {
        $users = User::query()
            ->whereNotNull('email_verified_at')
            ->whereNull('blocked_at')
            ->where('service_info', true)
            ->whereNotIn('id', $news->involvedUserIds())
            ->get();
        $schoolIds = $users->flatMap(fn (User $user) => collect($user->schools ?? [])->pluck('institution_id'))->filter()->unique();
        $types = Institution::whereKey($schoolIds->all())->pluck('type', 'id');

        return $users->filter(function (User $user) use ($news, $types) {
            $own = collect($user->schools ?? [])->pluck('institution_id')->filter()->map(fn ($id) => $types[$id] ?? null)->filter();
            if (in_array($news->audience_level, ['osnovna', 'srednja'], true) && $own->isNotEmpty() && ! $own->contains($news->audience_level)) {
                return false;
            }

            return ! $news->audience_district || ! $user->district || self::sameDistrict($news->audience_district, $user->district);
        })->values();
    }

    public function schools(News $news): Collection
    {
        $types = match ($news->audience_level) {
            'osnovna' => ['osnovna'],
            'srednja' => ['srednja'],
            'obe' => ['osnovna', 'srednja'],
            default => [],
        };
        if ($types === []) {
            return collect();
        }

        return Institution::query()
            ->whereIn('type', $types)
            ->whereNotNull('email')
            ->where('email', '!=', '')
            ->whereNull('mailing_unsubscribed_at')
            ->get()
            ->filter(fn (Institution $institution) => ! $news->audience_district || self::sameDistrict($news->audience_district, (string) $institution->district))
            ->values();
    }

    public function deliver(Carbon $now): int
    {
        $budget = max(0, (int) config('notifications.hourly_limit') - self::RESERVED_PER_HOUR - NotificationLog::where('created_at', '>', $now->copy()->subHour())->count());
        if ($budget === 0) {
            return 0;
        }

        $sent = 0;
        ServiceDelivery::with(['news.organization', 'institution', 'user'])
            ->where('status', ServiceDelivery::PENDING)
            ->orderByRaw('case when kind = ? then 0 else 1 end', [ServiceDelivery::USER])
            ->orderBy('id')
            ->limit($budget * 3)
            ->get()
            ->each(function (ServiceDelivery $delivery) use (&$sent, $budget) {
                if ($sent >= $budget) {
                    return false;
                }
                if (! $this->stillWanted($delivery)) {
                    $delivery->forceFill(['status' => ServiceDelivery::SKIPPED])->save();

                    return;
                }
                try {
                    Mail::to($delivery->email)->send(new ServiceInfoMail($delivery->news, $delivery->institution, $delivery->user));
                    $delivery->forceFill(['status' => ServiceDelivery::SENT, 'sent_at' => now()])->save();
                    $this->log();
                    if ($delivery->user) {
                        $this->inbox->record($delivery->user, 'service_info', $delivery->news->title, $delivery->news->summary, "/vesti/{$delivery->news->slug}", ['mail']);
                    }
                    $sent++;
                } catch (Throwable $error) {
                    report($error);
                    $delivery->forceFill(['status' => ServiceDelivery::FAILED, 'error' => Str::limit($error->getMessage(), 250)])->save();
                    $this->log($error);
                }
            });

        return $sent;
    }

    public static function sameDistrict(string $a, string $b): bool
    {
        $clean = fn (string $value) => SerbianText::fold(preg_replace('/\bokrug\b/iu', '', $value));

        return $clean($a) !== '' && $clean($a) === $clean($b);
    }

    public static function schoolUnsubscribeUrl(Institution $institution): string
    {
        return URL::signedRoute('service-info.school-unsubscribe', ['institution' => $institution->id]);
    }

    public static function userUnsubscribeUrl(User $user): string
    {
        return URL::signedRoute('service-info.user-unsubscribe', ['user' => $user->id]);
    }

    private function stillWanted(ServiceDelivery $delivery): bool
    {
        if (! $delivery->news || ! News::visible()->whereKey($delivery->news_id)->exists()) {
            return false;
        }

        return $delivery->kind === ServiceDelivery::USER
            ? $delivery->user && $delivery->user->service_info && ! $delivery->user->blocked_at
            : $delivery->institution && ! $delivery->institution->mailing_unsubscribed_at && config('notifications.school_mailing');
    }

    private function log(?Throwable $error = null): void
    {
        NotificationLog::create([
            'kind' => 'service',
            'channel' => 'mail',
            'status' => $error ? NotificationLog::FAILED : NotificationLog::SENT,
            'error' => $error ? mb_substr($error->getMessage(), 0, 1000) : null,
            'created_at' => now(),
        ]);
    }
}
