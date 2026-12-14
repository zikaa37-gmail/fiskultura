<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

final class Honeypot
{
    public const FIELD = 'website';

    public static function tripped(Request $request): bool
    {
        return trim((string) $request->input(self::FIELD, '')) !== '';
    }

    public static function allowMail(string $action, string $email, int $perHour = 3): bool
    {
        return RateLimiter::attempt("{$action}:".sha1(Str::lower(trim($email))), $perHour, fn () => true, 3600);
    }
}
