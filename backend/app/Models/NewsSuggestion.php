<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

#[Fillable(['organization_id', 'organization_source_id', 'origin', 'title', 'url', 'url_hash', 'published_on', 'excerpt', 'sender_name', 'sender_email', 'sender_organization', 'draft_status'])]
class NewsSuggestion extends Model
{
    public const FEED = 'feed';

    public const FORM = 'form';

    public const NEW = 'new';

    public const ACCEPTED = 'accepted';

    public const DISMISSED = 'dismissed';

    public const STATUSES = [self::NEW, self::ACCEPTED, self::DISMISSED];

    public const DRAFT_PENDING = 'pending';

    public const DRAFT_READY = 'ready';

    public const DRAFT_FAILED = 'failed';

    private const BOILERPLATE = [
        '/the post .{1,200}? appeared first on .{1,120}?(\.|$)/iu',
        '/\[(…|\.\.\.|&hellip;)\]/u',
        '/(преузмите|преузми|preuzmite|preuzmi)\s+(фајл|датотеку|документ|fajl|datoteku|dokument)/iu',
        '/(опширније|прочитајте више|прочитај више|детаљније|opširnije|pročitajte više|pročitaj više|detaljnije|read more|continue reading|download)(\s*(»|›|→|\.\.\.|…))?/iu',
    ];

    protected function casts(): array
    {
        return ['published_on' => 'date', 'reviewed_at' => 'datetime', 'notified_at' => 'datetime', 'draft' => 'array', 'relevant' => 'boolean'];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function source(): BelongsTo
    {
        return $this->belongsTo(OrganizationSource::class, 'organization_source_id');
    }

    public function news(): BelongsTo
    {
        return $this->belongsTo(News::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public static function cleanExcerpt(?string $text): ?string
    {
        $clean = trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags((string) $text), ENT_QUOTES | ENT_HTML5)));
        $clean = preg_replace(self::BOILERPLATE, ' ', $clean) ?? $clean;
        $clean = preg_replace('/(\S.{2,120}?)(?:[\s,;|·-]+\1)+/u', '$1', $clean) ?? $clean;
        $clean = trim(preg_replace('/\s+/u', ' ', $clean), " ,;:|·-");

        return mb_strlen(preg_replace('/[^\p{L}]/u', '', $clean)) < 12 ? null : Str::limit($clean, 500);
    }

    public static function hashUrl(?string $url): ?string
    {
        if (! $url) {
            return null;
        }

        $parts = parse_url(trim($url));
        $host = strtolower(preg_replace('/^www\./i', '', $parts['host'] ?? ''));
        $path = rtrim($parts['path'] ?? '', '/');
        $query = $parts['query'] ?? '';

        return sha1($host.$path.($query !== '' ? '?'.$query : ''));
    }

    public static function knownHashes(): array
    {
        $news = News::whereNotNull('source_url')->pluck('source_url')->map(fn (string $url) => self::hashUrl($url));

        return array_fill_keys([...self::whereNotNull('url_hash')->pluck('url_hash')->all(), ...$news->all()], true);
    }
}
