<?php

namespace App\Services\Notifications;

use App\Mail\NewsletterMail;
use App\Mail\NewsletterReminderMail;
use App\Models\Article;
use App\Models\News;
use App\Models\Newsletter;
use App\Models\NewsletterDelivery;
use App\Models\NotificationLog;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Inbox;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Throwable;

class NewsletterService
{
    public const EVENTS = ['seminar', 'takmicenje', 'konkurs'];

    private const PER_SECTION = 8;

    private const RESERVED_PER_HOUR = 20;

    public const REMIND_AFTER_MONTHS = 6;

    private const NOMINATIVE = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'];

    private const CATEGORY_LABELS = ['vest' => 'Vest', 'seminar' => 'Seminar', 'takmicenje' => 'Takmičenje', 'propis' => 'Propis', 'konkurs' => 'Konkurs', 'saopstenje' => 'Saopštenje', 'ostalo' => 'Ostalo'];

    private const MONTHS = ['januara', 'februara', 'marta', 'aprila', 'maja', 'juna', 'jula', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'];

    public function __construct(private readonly Inbox $inbox) {}

    public static function issueStart(Carbon $now): Carbon
    {
        $day = $now->day >= 15 ? 15 : 1;

        return $now->copy()->setDate($now->year, $now->month, $day)->setTime((int) config('notifications.newsletter_hour', 8), 0);
    }

    public function run(?Carbon $now = null): array
    {
        $now ??= now();
        $created = $this->createIssue($now);
        $sent = $this->deliver($now);
        $reminded = $this->remind($now);

        return ['created' => $created?->period_key, 'status' => $created?->status, 'sent' => $sent, 'reminded' => $reminded];
    }

    public function createIssue(Carbon $now): ?Newsletter
    {
        $start = self::issueStart($now);
        if ($now->lt($start)) {
            return null;
        }
        $key = $start->toDateString();
        if (Newsletter::where('period_key', $key)->exists()) {
            return null;
        }

        $from = Newsletter::where('status', Newsletter::SENT)->latest('id')->value('created_at') ?? $start->copy()->subDays(15);
        $from = Carbon::parse($from)->max($start->copy()->subDays(31));
        $sections = $this->sections(Carbon::parse($from), $now);
        $subject = $this->subject($start, $sections);

        if ($sections === []) {
            return Newsletter::create(['period_key' => $key, 'subject' => $subject, 'sections' => [], 'status' => Newsletter::SKIPPED, 'covers_from' => $from]);
        }

        $newsletter = Newsletter::create(['period_key' => $key, 'subject' => $subject, 'sections' => $sections, 'status' => Newsletter::SENDING, 'covers_from' => $from]);
        $rows = $this->recipients()->pluck('id')->map(fn (int $id) => ['newsletter_id' => $newsletter->id, 'user_id' => $id, 'status' => NewsletterDelivery::PENDING])->all();
        foreach (array_chunk($rows, 500) as $chunk) {
            NewsletterDelivery::insert($chunk);
        }
        $newsletter->forceFill(['recipients_count' => count($rows)])->save();

        return $newsletter;
    }

    public function deliver(Carbon $now): int
    {
        $budget = $this->budget($now);
        if ($budget <= 0) {
            return 0;
        }

        $sent = 0;
        NewsletterDelivery::with(['newsletter', 'user'])
            ->where('status', NewsletterDelivery::PENDING)
            ->orderBy('id')
            ->limit($budget)
            ->get()
            ->each(function (NewsletterDelivery $delivery) use (&$sent) {
                $user = $delivery->user;
                if (! $user || ! $this->recipients()->whereKey($user->id)->exists()) {
                    $delivery->forceFill(['status' => NewsletterDelivery::SKIPPED])->save();

                    return;
                }
                try {
                    Mail::to($user->email)->send(new NewsletterMail($delivery->newsletter, $user));
                    $delivery->forceFill(['status' => NewsletterDelivery::SENT, 'sent_at' => now()])->save();
                    $this->log();
                    $this->inbox->record($user, 'newsletter', $delivery->newsletter->subject, 'Pregled najvažnijeg sa portala za protekle dve nedelje.', '/vesti', ['mail']);
                    $sent++;
                } catch (Throwable $error) {
                    report($error);
                    $delivery->forceFill(['status' => NewsletterDelivery::FAILED, 'error' => Str::limit($error->getMessage(), 250)])->save();
                    $this->log($error);
                }
            });

        Newsletter::where('status', Newsletter::SENDING)
            ->whereDoesntHave('deliveries', fn (Builder $query) => $query->where('status', NewsletterDelivery::PENDING))
            ->get()
            ->each(fn (Newsletter $newsletter) => $newsletter->forceFill([
                'status' => Newsletter::SENT,
                'sent_at' => now(),
                'sent_count' => $newsletter->deliveries()->where('status', NewsletterDelivery::SENT)->count(),
            ])->save());

        return $sent;
    }

    public function recipients(): Builder
    {
        $unsubscribed = Subscription::whereNotNull('unsubscribed_at')->pluck('email')->map(fn (string $email) => mb_strtolower($email));

        return User::query()
            ->whereNotNull('email_verified_at')
            ->whereNull('blocked_at')
            ->where('newsletter', true)
            ->when($unsubscribed->isNotEmpty(), fn (Builder $query) => $query->whereNotIn('email', $unsubscribed->all()));
    }

    public function sections(Carbon $from, Carbon $to): array
    {
        $site = rtrim((string) config('app.frontend_url'), '/');
        $news = News::visible()
            ->with('organization')
            ->where('published_at', '>', $from)
            ->where('published_at', '<=', $to)
            ->orderByDesc('featured')
            ->orderByDesc('published_at')
            ->get();
        $item = fn (string $title, ?string $summary, string $url, ?string $meta = null) => ['title' => $title, 'summary' => $summary ? Str::limit(trim($summary), 220) : null, 'url' => $url, 'meta' => $meta];
        $newsItem = fn (News $entry) => $item($entry->title, $entry->summary, "{$site}/vesti/{$entry->slug}", trim((self::CATEGORY_LABELS[$entry->category] ?? 'Vest').($entry->organization ? ' · '.($entry->organization->short_name ?: $entry->organization->name) : '')));

        $sections = [
            [
                'key' => 'events',
                'icon' => '📅',
                'title' => 'Seminari, takmičenja i konkursi',
                'items' => $news->filter(fn (News $entry) => in_array($entry->category, self::EVENTS, true))->take(self::PER_SECTION)
                    ->map($newsItem)->values()->all(),
                'more' => ['label' => 'Sve vesti', 'url' => "{$site}/vesti"],
            ],
            [
                'key' => 'news',
                'icon' => '📰',
                'title' => 'Vesti iz struke i prosvete',
                'items' => $news->reject(fn (News $entry) => in_array($entry->category, self::EVENTS, true))->take(self::PER_SECTION)
                    ->map($newsItem)->values()->all(),
                'more' => ['label' => 'Sve vesti', 'url' => "{$site}/vesti"],
            ],
            [
                'key' => 'articles',
                'icon' => '✍️',
                'title' => 'Priče kolega',
                'items' => Article::visible()->with('author')->where('published_at', '>', $from)->where('published_at', '<=', $to)->orderByDesc('published_at')->limit(self::PER_SECTION)->get()
                    ->map(fn (Article $article) => $item($article->title, $article->summary, "{$site}/tekstovi/{$article->slug}", trim(($article->kind === Article::COLUMN ? 'Kolumna' : 'Tekst').($article->author ? ' · '.($article->byline ?? $article->author->byline ?? $article->author->name) : ''))))->values()->all(),
                'more' => ['label' => 'Svi tekstovi', 'url' => "{$site}/tekstovi"],
            ],
        ];

        return array_values(array_filter($sections, fn (array $section) => $section['items'] !== []));
    }

    public static function periodLabel(Carbon $start): string
    {
        $covered = $start->copy()->subDay();

        return Str::ucfirst(self::NOMINATIVE[$covered->month - 1]).' '.$covered->year.' · '.($covered->day < 15 ? 'prvi deo' : 'drugi deo');
    }

    public static function intro(array $sections): string
    {
        $parts = [];
        foreach ($sections as $section) {
            $count = count($section['items']);
            $parts[] = match ($section['key'] ?? '') {
                'events' => $count.' '.self::plural($count, 'najavu seminara ili takmičenja', 'najave seminara i takmičenja', 'najava seminara i takmičenja'),
                'articles' => $count.' '.self::plural($count, 'tekst kolega', 'teksta kolega', 'tekstova kolega'),
                default => $count.' '.self::plural($count, 'vest', 'vesti', 'vesti'),
            };
        }
        $list = count($parts) > 1 ? implode(', ', array_slice($parts, 0, -1)).' i '.end($parts) : ($parts[0] ?? '');

        return "Za protekle dve nedelje izdvojili smo {$list}. Sve je kratko, sa linkom na ceo tekst.";
    }

    private static function plural(int $count, string $one, string $few, string $many): string
    {
        $mod10 = $count % 10;
        $mod100 = $count % 100;

        return match (true) {
            $mod10 === 1 && $mod100 !== 11 => $one,
            $mod10 >= 2 && $mod10 <= 4 && ($mod100 < 12 || $mod100 > 14) => $few,
            default => $many,
        };
    }

    public function subject(Carbon $start, array $sections): string
    {
        $covered = $start->copy()->subDay();
        $half = $covered->day < 15 ? 'prva polovina' : 'druga polovina';
        $top = $sections[0]['items'][0]['title'] ?? null;

        return Str::limit('Fiskultura, '.$half.' '.self::MONTHS[$covered->month - 1].($top ? ": {$top}" : ''), 150);
    }

    public static function unsubscribeUrl(User $user): string
    {
        return URL::signedRoute('newsletter.unsubscribe', ['user' => $user->id]);
    }

    public static function resubscribeUrl(User $user): string
    {
        return URL::temporarySignedRoute('newsletter.resubscribe', now()->addDays(60), ['user' => $user->id]);
    }

    public function remind(Carbon $now, int $limit = 20): int
    {
        $limit = min($limit, $this->budget($now));
        if ($limit <= 0) {
            return 0;
        }
        $threshold = $now->copy()->subMonths(self::REMIND_AFTER_MONTHS);
        $sent = 0;
        User::query()
            ->where('newsletter', false)
            ->whereNotNull('email_verified_at')
            ->whereNull('blocked_at')
            ->where('newsletter_unsubscribed_at', '<=', $threshold)
            ->where(fn (Builder $query) => $query->whereNull('newsletter_reminded_at')->orWhere('newsletter_reminded_at', '<=', $threshold))
            ->orderBy('id')
            ->limit($limit)
            ->get()
            ->each(function (User $user) use (&$sent) {
                try {
                    Mail::to($user->email)->send(new NewsletterReminderMail($user));
                    $this->log();
                    $this->inbox->record($user, 'newsletter', 'Da li želite ponovo pregled novosti?', 'Pre nekoliko meseci ste se odjavili od pregleda novosti. Možete ga ponovo uključiti u profilu.', '/profil', ['mail']);
                    $sent++;
                } catch (Throwable $error) {
                    report($error);
                    $this->log($error);
                }
                $user->forceFill(['newsletter_reminded_at' => now()])->save();
            });

        return $sent;
    }

    private function budget(Carbon $now): int
    {
        $used = NotificationLog::where('created_at', '>', $now->copy()->subHour())->count();

        return max(0, (int) config('notifications.hourly_limit') - self::RESERVED_PER_HOUR - $used);
    }

    private function log(?Throwable $error = null): void
    {
        NotificationLog::create([
            'kind' => 'newsletter',
            'channel' => 'mail',
            'status' => $error ? NotificationLog::FAILED : NotificationLog::SENT,
            'error' => $error ? mb_substr($error->getMessage(), 0, 1000) : null,
            'created_at' => now(),
        ]);
    }
}
