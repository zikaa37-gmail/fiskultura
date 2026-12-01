<?php

namespace App\Services;

use App\Models\Institution;
use App\Support\SerbianText;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class SchoolEmailFinder
{
    private const USER_AGENT = 'Mozilla/5.0 (compatible; FiskulturaSources/1.0; +https://fiskultura.rs)';

    private const EMAIL = '/[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/i';

    private const IGNORED = ['example', 'sentry', 'wixpress', 'wordpress', 'domain.', 'email.com', 'yourmail', 'gstatic', 'schema.org'];

    public function __construct(private readonly SourceChecker $checker) {}

    public function find(Institution $institution): ?string
    {
        $website = $this->normalizeUrl($institution->website);
        if (! $website || ! $this->checker->allowed($website)) {
            return null;
        }

        $candidates = [];
        $home = $this->fetch($website);
        if ($home === null) {
            return null;
        }
        $this->collect($home, $website, $candidates);
        foreach (array_slice($this->contactPages($home, $website), 0, 3) as $page) {
            if ($this->checker->allowed($page) && ($html = $this->fetch($page)) !== null) {
                $this->collect($html, $website, $candidates);
            }
        }

        arsort($candidates);

        return array_key_first($candidates);
    }

    public function pick(array $emails, ?string $website = null): ?string
    {
        $candidates = [];
        foreach ($emails as $email) {
            $this->score(mb_strtolower(trim($email)), '', $website, $candidates);
        }
        arsort($candidates);

        return array_key_first($candidates);
    }

    private function collect(string $html, string $website, array &$candidates): void
    {
        $html = preg_replace('~<(script|style|noscript)\b.*?</\1>~is', ' ', $html) ?? $html;
        $text = html_entity_decode(strip_tags(preg_replace('~<a\b[^>]*href=["\']mailto:([^"\'?]+)[^>]*>~i', ' $1 ', $html) ?? $html), ENT_QUOTES | ENT_HTML5);
        $text = preg_replace('/\s*(\[at\]|\(at\)|\{at\}| at )\s*/i', '@', $text) ?? $text;
        $text = preg_replace('/\s*(\[dot\]|\(dot\)|\{dot\})\s*/i', '.', $text) ?? $text;
        if (preg_match_all(self::EMAIL, $text, $matches, PREG_OFFSET_CAPTURE)) {
            foreach ($matches[0] as [$email, $offset]) {
                $context = mb_strtolower(SerbianText::latin(substr($text, max(0, $offset - 120), 120)));
                $this->score(mb_strtolower($email), $context, $website, $candidates);
            }
        }
    }

    private function score(string $email, string $context, ?string $website, array &$candidates): void
    {
        if (preg_match('/\.(png|jpe?g|gif|svg|webp)$/i', $email) || Str::contains($email, self::IGNORED) || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return;
        }
        $local = Str::before($email, '@');
        $domain = Str::after($email, '@');
        $score = 10;
        if (str_contains($local, 'sekretar') || str_contains($context, 'sekretar')) {
            $score += 100;
        }
        if (preg_match('/^(info|kontakt|office|skola|škola|os|ss|osnovna|srednja|gimnazija|tehnicka|ekonomska)/', $local) || str_contains($context, 'kontakt') || str_contains($context, 'e-mail') || str_contains($context, 'email')) {
            $score += 40;
        }
        if (str_contains($local, 'direktor') || str_contains($context, 'direktor')) {
            $score += 15;
        }
        if (preg_match('/(racunovod|finans|pedagog|psiholog|biblioteka|nabavk|jnabavk)/', $local.' '.$context)) {
            $score -= 20;
        }
        $host = $website ? Str::after(Str::lower((string) parse_url($website, PHP_URL_HOST)), 'www.') : null;
        if ($host && ($domain === $host || str_ends_with($host, '.'.$domain) || str_ends_with($domain, '.'.$host))) {
            $score += 20;
        }
        $candidates[$email] = max($candidates[$email] ?? 0, $score);
    }

    private function contactPages(string $html, string $base): array
    {
        $pages = [];
        if (preg_match_all('~<a\b[^>]*href=["\']([^"\'#]+)["\'][^>]*>(.*?)</a>~is', $html, $links, PREG_SET_ORDER)) {
            foreach ($links as [, $href, $label]) {
                $haystack = SerbianText::fold($href.' '.strip_tags($label));
                if (preg_match('/kontakt|contact|sekretar/', $haystack)) {
                    $url = $this->absolute(html_entity_decode($href), $base);
                    if ($url && parse_url($url, PHP_URL_HOST) === parse_url($base, PHP_URL_HOST)) {
                        $pages[$url] = true;
                    }
                }
            }
        }

        return array_keys($pages);
    }

    private function fetch(string $url): ?string
    {
        try {
            $response = Http::withHeaders(['User-Agent' => self::USER_AGENT, 'Accept' => 'text/html'])->timeout(15)->connectTimeout(8)->get($url);
        } catch (Throwable) {
            return null;
        }

        return $response->successful() ? mb_substr($response->body(), 0, 600000) : null;
    }

    private function normalizeUrl(?string $url): ?string
    {
        $url = trim((string) $url);
        if ($url === '') {
            return null;
        }
        if (! preg_match('~^https?://~i', $url)) {
            $url = 'http://'.$url;
        }

        return filter_var($url, FILTER_VALIDATE_URL) ? $url : null;
    }

    private function absolute(string $href, string $base): ?string
    {
        if (preg_match('~^(mailto|tel|javascript):~i', $href)) {
            return null;
        }
        if (preg_match('~^https?://~i', $href)) {
            return $href;
        }
        $parts = parse_url($base);
        $origin = ($parts['scheme'] ?? 'http').'://'.($parts['host'] ?? '');

        return str_starts_with($href, '/') ? $origin.$href : rtrim($origin.'/'.ltrim(dirname($parts['path'] ?? '/'), '/'), '/').'/'.$href;
    }
}
