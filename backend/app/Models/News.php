<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

#[Fillable(['slug', 'title', 'summary', 'body', 'category', 'audience_level', 'audience_district', 'organization_id', 'source_url', 'source_type', 'source_published_at', 'extra_sources', 'status', 'published_at', 'featured', 'cover_image', 'author_id', 'published_by'])]
class News extends Model
{
    public const CATEGORIES = ['vest', 'seminar', 'takmicenje', 'propis', 'konkurs', 'saopstenje', 'ostalo'];

    public const SOURCE_TYPES = ['sajt', 'facebook', 'instagram', 'youtube', 'mediji', 'ostalo'];

    public const DRAFT = 'draft';

    public const PUBLISHED = 'published';

    public const ARCHIVE_MONTHS = 3;

    public const LEVELS = ['osnovna', 'srednja', 'obe'];

    public const SERVICE_CATEGORIES = ['takmicenje', 'seminar', 'konkurs'];

    public const RECENT = 'novije';

    public const ARCHIVE = 'arhiva';

    public const PERIODS = [self::RECENT, self::ARCHIVE];

    protected function casts(): array
    {
        return [
            'source_published_at' => 'date',
            'extra_sources' => 'array',
            'published_at' => 'datetime',
            'sort_at' => 'datetime',
            'service_queued_at' => 'datetime',
            'featured' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (News $news) {
            $source = $news->source_published_at?->copy()->setTime(12, 0);
            $news->sort_at = $source && $news->published_at ? $source->min($news->published_at) : ($source ?? $news->published_at);
        });
    }

    public function scopeNewestFirst(Builder $query): Builder
    {
        return $query->orderByDesc('sort_at')->orderByDesc('published_at')->orderByDesc('id');
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function involvedUserIds(): array
    {
        return array_values(array_unique(array_filter([(int) $this->author_id, (int) $this->published_by])));
    }

    public function involves(?int $userId, ?string $email = null): bool
    {
        $ids = $this->involvedUserIds();
        if ($userId && in_array($userId, $ids, true)) {
            return true;
        }

        return $email !== null && $email !== '' && $ids !== [] && User::whereKey($ids)->where('email', $email)->exists();
    }

    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('status', self::PUBLISHED)->where('published_at', '<=', now());
    }

    public static function archiveCutoff(): \Illuminate\Support\Carbon
    {
        return now()->subMonths(self::ARCHIVE_MONTHS)->startOfDay();
    }

    public function scopePeriod(Builder $query, ?string $period, ?int $month = null): Builder
    {
        return $query
            ->when($period === self::RECENT, fn (Builder $inner) => $inner->where(fn (Builder $recent) => $recent
                ->whereNull('sort_at')
                ->orWhere('sort_at', '>=', self::archiveCutoff())
                ->orWhere('featured', true)))
            ->when($period === self::ARCHIVE, fn (Builder $inner) => $inner->where('sort_at', '<', self::archiveCutoff()))
            ->when($month, fn (Builder $inner, int $value) => $inner->whereMonth('sort_at', $value));
    }

    public function socialPosts(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(InstagramPost::class, 'source_id')->where('source_type', 'news');
    }

    public static function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::limit(Str::slug($title), 140, '') ?: 'vest';
        $slug = $base;
        $suffix = 2;

        while (self::where('slug', $slug)->when($ignoreId, fn ($query) => $query->whereKeyNot($ignoreId))->exists()) {
            $slug = "{$base}-{$suffix}";
            $suffix++;
        }

        return $slug;
    }

    public static function sourceTypeFor(?string $url, ?Organization $organization = null): ?string
    {
        if (! $url) {
            return null;
        }

        $host = Str::after(Str::lower((string) parse_url($url, PHP_URL_HOST)), 'www.');
        $organizationHost = $organization?->website ? Str::after(Str::lower((string) parse_url($organization->website, PHP_URL_HOST)), 'www.') : null;

        return match (true) {
            str_contains($host, 'facebook.com') || str_contains($host, 'fb.com') => 'facebook',
            str_contains($host, 'instagram.com') => 'instagram',
            str_contains($host, 'youtube.com') || str_contains($host, 'youtu.be') => 'youtube',
            $organizationHost !== null && $host === $organizationHost => 'sajt',
            default => 'mediji',
        };
    }
}
