<?php

namespace App\Services\Notifications;

use App\Models\News;
use App\Models\NotificationLog;
use App\Models\Subscription;
use Illuminate\Support\Carbon;
use Throwable;

class NewsNotifier
{
    public function remainingBudget(Carbon $now): int
    {
        $sent = NotificationLog::where('created_at', '>', $now->copy()->subHour())->count();

        return max(0, (int) config('notifications.hourly_limit') - $sent);
    }

    public function record(?Subscription $subscription, string $kind, ?News $news = null, ?Throwable $error = null): void
    {
        NotificationLog::create([
            'subscription_id' => $subscription?->id,
            'news_id' => $news?->id,
            'kind' => $kind,
            'channel' => $subscription?->channel ?? 'mail',
            'status' => $error ? NotificationLog::FAILED : NotificationLog::SENT,
            'error' => $error ? mb_substr($error->getMessage(), 0, 1000) : null,
            'created_at' => now(),
        ]);
    }
}
