<?php

namespace App\Services;

use App\Models\News;
use App\Models\NewsSuggestion;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class SimilarSuggestions
{
    public const DAYS = 7;

    public const THRESHOLD = 85.0;

    public const WORDS = 0.6;

    public function forPage(Collection $suggestions): array
    {
        $suggestions = $suggestions->filter(fn (NewsSuggestion $suggestion) => $suggestion->organization_id);
        if ($suggestions->isEmpty()) {
            return [];
        }
        $dates = $suggestions->map(fn (NewsSuggestion $suggestion) => self::day($suggestion));
        $from = $dates->min()->copy()->subDays(self::DAYS);
        $to = $dates->max()->copy()->addDays(self::DAYS)->endOfDay();
        $organizations = $suggestions->pluck('organization_id')->unique()->values()->all();

        $others = NewsSuggestion::query()
            ->whereIn('organization_id', $organizations)
            ->where('status', '!=', NewsSuggestion::DISMISSED)
            ->whereRaw('coalesce(published_on, date(created_at)) between ? and ?', [$from->toDateString(), $to->toDateString()])
            ->get(['id', 'organization_id', 'title', 'draft', 'published_on', 'created_at', 'news_id']);
        $news = News::query()
            ->whereIn('organization_id', $organizations)
            ->whereBetween('sort_at', [$from, $to])
            ->get(['id', 'organization_id', 'title', 'status', 'sort_at']);

        $result = [];
        foreach ($suggestions as $suggestion) {
            $day = self::day($suggestion);
            $titles = array_filter([$suggestion->title, $suggestion->draft['title'] ?? null]);
            $match = null;
            foreach ($others as $other) {
                if ($other->id === $suggestion->id || $other->organization_id !== $suggestion->organization_id || abs(self::day($other)->diffInDays($day)) > self::DAYS) {
                    continue;
                }
                if (self::alike($titles, array_filter([$other->title, $other->draft['title'] ?? null]))) {
                    $match = ['kind' => 'suggestion', 'id' => $other->id, 'title' => $other->draft['title'] ?? $other->title];
                    break;
                }
            }
            if (! $match) {
                foreach ($news as $item) {
                    if ($item->id === $suggestion->news_id || $item->organization_id !== $suggestion->organization_id || abs($item->sort_at->diffInDays($day)) > self::DAYS) {
                        continue;
                    }
                    if (self::alike($titles, [$item->title])) {
                        $match = ['kind' => 'news', 'id' => $item->id, 'title' => $item->title, 'status' => $item->status];
                        break;
                    }
                }
            }
            if ($match) {
                $result[$suggestion->id] = $match;
            }
        }

        return $result;
    }

    public static function alike(array $left, array $right): bool
    {
        foreach ($left as $a) {
            foreach ($right as $b) {
                similar_text(self::fold($a), self::fold($b), $percent);
                if ($percent >= self::THRESHOLD && self::sharedWords(self::fold($a), self::fold($b)) >= self::WORDS) {
                    return true;
                }
            }
        }

        return false;
    }

    private static function sharedWords(string $a, string $b): float
    {
        $left = array_values(array_unique(array_filter(explode(' ', $a), fn (string $word) => mb_strlen($word) > 2)));
        $right = array_values(array_unique(array_filter(explode(' ', $b), fn (string $word) => mb_strlen($word) > 2)));
        if ($left === [] || $right === []) {
            return 0.0;
        }
        $shared = 0;
        foreach ($left as $word) {
            foreach ($right as $other) {
                if (levenshtein($word, $other) <= 1) {
                    $shared++;
                    break;
                }
            }
        }

        return $shared / (count($left) + count($right) - $shared);
    }

    private static function fold(string $title): string
    {
        return trim(preg_replace('~[^a-z0-9]+~', ' ', Str::lower(Str::ascii($title))));
    }

    private static function day(NewsSuggestion $suggestion): Carbon
    {
        return ($suggestion->published_on ?? $suggestion->created_at)->copy()->startOfDay();
    }
}
