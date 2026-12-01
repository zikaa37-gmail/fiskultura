<?php

return [
    'hourly_limit' => (int) env('NOTIFY_HOURLY_LIMIT', 100),
    'instant_window_days' => (int) env('NOTIFY_INSTANT_WINDOW_DAYS', 3),
    'digest_hour' => (int) env('NOTIFY_DIGEST_HOUR', 7),
    'newsletter_hour' => (int) env('NEWSLETTER_HOUR', 8),
    'school_mailing' => (bool) env('SCHOOL_MAILING', false),
    'suggestions_count_token' => (string) env('SUGGESTIONS_COUNT_TOKEN', ''),
    'remote_suggestions_url' => (string) env('REMOTE_SUGGESTIONS_URL', ''),
    'suggestion_recipients' => array_values(array_filter(array_map('trim', explode(',', (string) env('NEWS_SUGGESTIONS_NOTIFY', ''))))),
];
