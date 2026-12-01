<?php

namespace App\Services;

use App\Mail\NewsSuggestionsDigestMail;
use App\Models\NewsSuggestion;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SuggestionNotifier
{
    public function __construct(private readonly Inbox $inbox) {}

    public static function recipients(): Collection
    {
        $editors = User::query()->whereIn('role', [User::EDITOR, User::ADMIN])->whereNull('blocked_at')->whereNotNull('email_verified_at')->pluck('email');

        return $editors
            ->merge(config('notifications.suggestion_recipients', []))
            ->map(fn (string $email) => mb_strtolower(trim($email)))
            ->filter()
            ->unique()
            ->values();
    }

    public function notify(): int
    {
        $suggestions = NewsSuggestion::with('organization')
            ->where('status', NewsSuggestion::NEW)
            ->whereNull('notified_at')
            ->where(fn ($query) => $query->whereNull('draft_status')->orWhere('draft_status', '!=', NewsSuggestion::DRAFT_PENDING))
            ->orderByDesc('id')
            ->get();
        $skipped = $suggestions->filter(fn (NewsSuggestion $suggestion) => $suggestion->relevant === false);
        if ($skipped->isNotEmpty()) {
            NewsSuggestion::whereKey($skipped->modelKeys())->update(['notified_at' => now()]);
            $suggestions = $suggestions->diff($skipped)->values();
        }
        if ($suggestions->isEmpty()) {
            return 0;
        }

        $recipients = self::recipients();
        if ($recipients->isEmpty()) {
            Log::warning('Predlozi vesti bez primaoca', ['count' => $suggestions->count()]);
        } else {
            try {
                Mail::to($recipients->all())->send(new NewsSuggestionsDigestMail($suggestions));
            } catch (Throwable $error) {
                report($error);

                return 0;
            }
            $count = $suggestions->count();
            $this->inbox->recordForEmails($recipients, 'news_suggestion', $count === 1 ? "Predlog vesti: {$suggestions->first()->title}" : "Novi predlozi vesti ({$count})", 'Nacrti vesti su spremni. Pregledajte ih i objavite.', '/admin/predlozi');
        }

        NewsSuggestion::whereKey($suggestions->modelKeys())->update(['notified_at' => now()]);

        return $suggestions->count();
    }
}
