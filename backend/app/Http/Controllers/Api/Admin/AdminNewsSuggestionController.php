<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\News;
use App\Models\NewsSuggestion;
use App\Services\Ai\NewsDrafter;
use App\Services\SimilarSuggestions;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Throwable;

class AdminNewsSuggestionController extends Controller
{
    private const OPEN = 'open';

    private const OLD = 'old';

    private const DRAFTS = 'drafts';

    private const IRRELEVANT = 'irrelevant';

    public function __construct(private readonly NewsDrafter $drafter, private readonly SimilarSuggestions $similar) {}

    public function list(Request $request)
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in([...NewsSuggestion::STATUSES, self::OPEN, self::OLD, self::IRRELEVANT, self::DRAFTS])],
            'category' => ['nullable', Rule::in(News::CATEGORIES)],
            'origin' => ['nullable', Rule::in([NewsSuggestion::FEED, NewsSuggestion::FORM])],
            'organization' => ['nullable', 'string', 'max:100'],
            'search' => ['nullable', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $page = NewsSuggestion::with(['organization', 'source', 'news', 'reviewer'])
            ->tap(fn (Builder $query) => $this->whereStatus($query, $filters['status'] ?? self::OPEN))
            ->when($filters['category'] ?? null, fn (Builder $query, string $category) => $query->where('category', $category))
            ->when($filters['origin'] ?? null, fn (Builder $query, string $origin) => $query->where('origin', $origin))
            ->when($filters['organization'] ?? null, fn (Builder $query, string $slug) => $query->whereHas('organization', fn (Builder $organization) => $organization->where('slug', $slug)))
            ->when($filters['search'] ?? null, fn (Builder $query, string $search) => $query->where(fn (Builder $inner) => $inner
                ->where('title', 'like', "%{$search}%")
                ->orWhere('excerpt', 'like', "%{$search}%")
                ->orWhere('sender_organization', 'like', "%{$search}%")))
            ->orderByRaw('coalesce(published_on, date(created_at)) desc')
            ->orderByDesc('id')
            ->paginate(25, page: $filters['page'] ?? 1);

        $similar = $this->similar->forPage($page->getCollection());

        return response()->json([
            'data' => $page->getCollection()->map(fn (NewsSuggestion $suggestion) => [...$this->present($suggestion), 'similar' => $similar[$suggestion->id] ?? null])->values(),
            'meta' => [
                'page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
            ],
            'counts' => [
                ...NewsSuggestion::query()->select('status', DB::raw('count(*) as total'))->groupBy('status')->pluck('total', 'status')->all(),
                self::OPEN => $this->whereStatus(NewsSuggestion::query(), self::OPEN)->count(),
                self::OLD => $this->whereStatus(NewsSuggestion::query(), self::OLD)->count(),
                self::DRAFTS => $this->whereStatus(NewsSuggestion::query(), self::DRAFTS)->count(),
                self::IRRELEVANT => $this->whereStatus(NewsSuggestion::query(), self::IRRELEVANT)->count(),
            ],
        ]);
    }

    public function accept(Request $request, NewsSuggestion $suggestion)
    {
        if ($suggestion->status === NewsSuggestion::ACCEPTED && $suggestion->news) {
            return response()->json(['news_id' => $suggestion->news_id, 'suggestion' => $this->present($suggestion)]);
        }

        $draft = $suggestion->draft_status === NewsSuggestion::DRAFT_READY && $suggestion->draft && ! NewsDrafter::isThin($suggestion->draft['body'] ?? '') && ! NewsDrafter::isThin($suggestion->draft['summary'] ?? '') ? $suggestion->draft : $this->drafter->draft($suggestion);

        $news = DB::transaction(function () use ($request, $suggestion, $draft) {
            $organization = $suggestion->organization;
            $title = ($draft['title'] ?? '') ?: $suggestion->title;
            $news = News::create([
                'slug' => News::uniqueSlug($title),
                'title' => $title,
                'summary' => $draft['summary'] ?? '',
                'body' => ($draft['body'] ?? '') ?: null,
                'category' => $draft['category'] ?? 'vest',
                'audience_level' => $draft['level'] ?? null,
                'audience_district' => $draft['district'] ?? null,
                'organization_id' => $organization?->id,
                'source_url' => $suggestion->url,
                'source_type' => News::sourceTypeFor($suggestion->url, $organization),
                'source_published_at' => $suggestion->published_on ?? $suggestion->created_at,
                'extra_sources' => ($draft['sources'] ?? []) ?: null,
                'status' => News::DRAFT,
                'author_id' => $request->user()->id,
            ]);
            $this->review($suggestion, NewsSuggestion::ACCEPTED, $request->user()->id, $news->id);

            return $news;
        });

        return response()->json(['news_id' => $news->id, 'suggestion' => $this->present($suggestion->fresh(['organization', 'source', 'news', 'reviewer']))], 201);
    }

    public function update(Request $request, NewsSuggestion $suggestion)
    {
        $data = $request->validate([
            'status' => ['required_without:relevant', Rule::in([NewsSuggestion::NEW, NewsSuggestion::DISMISSED])],
            'relevant' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('relevant', $data)) {
            $suggestion->forceFill(['relevant' => $data['relevant']])->save();
        }
        if (isset($data['status'])) {
            DB::transaction(function () use ($suggestion, $data, $request) {
                $draft = $data['status'] === NewsSuggestion::DISMISSED && $suggestion->news?->status === News::DRAFT ? $suggestion->news : null;
                if ($draft) {
                    $suggestion->forceFill(['news_id' => null])->save();
                    $draft->delete();
                }
                $this->review($suggestion, $data['status'], $data['status'] === NewsSuggestion::NEW ? null : $request->user()->id);
            });
        }

        return response()->json($this->present($suggestion->fresh(['organization', 'source', 'news', 'reviewer'])));
    }

    public function pending()
    {
        return response()->json([
            'open' => $this->openCount(),
            'suggestions' => $this->whereStatus(NewsSuggestion::query(), self::OPEN)->count(),
            'drafts' => News::where('status', News::DRAFT)->count(),
            'remote' => $this->remoteCount(),
        ]);
    }

    public function publicCount(Request $request)
    {
        $token = (string) config('notifications.suggestions_count_token');
        abort_if($token === '' || ! hash_equals($token, (string) $request->header('X-Suggestions-Token')), 404);

        return response()->json(['open' => $this->openCount()]);
    }

    private function openCount(): int
    {
        return $this->whereStatus(NewsSuggestion::query(), self::OPEN)->count() + News::where('status', News::DRAFT)->count();
    }

    private function remoteCount(): ?array
    {
        $base = rtrim((string) config('notifications.remote_suggestions_url'), '/');
        $token = (string) config('notifications.suggestions_count_token');
        if ($base === '' || $token === '') {
            return null;
        }

        return Cache::remember('remote-suggestions-count', 300, function () use ($base, $token) {
            try {
                $response = Http::withHeaders(['X-Suggestions-Token' => $token, 'Accept' => 'application/json'])->timeout(8)->get("{$base}/api/public/news-suggestions/count");

                return $response->successful() ? ['open' => (int) $response->json('open'), 'url' => "{$base}/admin/predlozi"] : null;
            } catch (Throwable) {
                return null;
            }
        });
    }

    public function redraft(NewsSuggestion $suggestion)
    {
        abort_if($suggestion->status !== NewsSuggestion::NEW, 422, 'Nacrt se pravi samo za predloge koji čekaju.');
        $this->drafter->draft($suggestion);

        return response()->json($this->present($suggestion->fresh(['organization', 'source', 'news', 'reviewer'])));
    }

    private function whereStatus(Builder $query, string $status): Builder
    {
        $cutoff = News::archiveCutoff()->toDateString();

        return match ($status) {
            self::OPEN => $query->where('status', NewsSuggestion::NEW)->where(fn (Builder $relevant) => $relevant->whereNull('relevant')->orWhere('relevant', true))->whereRaw('coalesce(published_on, date(created_at)) >= ?', [$cutoff]),
            self::DRAFTS => $query->where('status', NewsSuggestion::ACCEPTED)->whereHas('news', fn (Builder $news) => $news->where('status', News::DRAFT)),
            self::OLD => $query->where('status', NewsSuggestion::NEW)->where(fn (Builder $relevant) => $relevant->whereNull('relevant')->orWhere('relevant', true))->whereRaw('coalesce(published_on, date(created_at)) < ?', [$cutoff]),
            self::IRRELEVANT => $query->where('status', NewsSuggestion::NEW)->where('relevant', false),
            default => $query->where('status', $status),
        };
    }

    private function review(NewsSuggestion $suggestion, string $status, ?int $reviewer, ?int $newsId = null): void
    {
        $suggestion->forceFill([
            'status' => $status,
            'reviewed_by' => $reviewer,
            'reviewed_at' => $reviewer ? now() : null,
            'news_id' => $newsId ?? ($status === NewsSuggestion::NEW ? null : $suggestion->news_id),
        ])->save();
    }

    private function present(NewsSuggestion $suggestion): array
    {
        return [
            'id' => $suggestion->id,
            'origin' => $suggestion->origin,
            'status' => $suggestion->status,
            'title' => $suggestion->title,
            'url' => $suggestion->url,
            'excerpt' => $suggestion->excerpt,
            'category' => $suggestion->category,
            'relevant' => $suggestion->relevant,
            'relevance_reason' => $suggestion->relevance_reason,
            'draft' => $suggestion->draft ? ['title' => $suggestion->draft['title'] ?? null, 'summary' => $suggestion->draft['summary'] ?? null, 'ai' => (bool) ($suggestion->draft['ai'] ?? false)] : null,
            'draft_status' => $suggestion->draft_status,
            'draft_error' => $suggestion->draft_error,
            'published_on' => $suggestion->published_on?->toDateString(),
            'created_at' => $suggestion->created_at?->toIso8601String(),
            'organization' => $suggestion->organization ? ['id' => $suggestion->organization->id, 'slug' => $suggestion->organization->slug, 'name' => $suggestion->organization->short_name ?: $suggestion->organization->name] : null,
            'source_type' => $suggestion->source?->type,
            'sender' => $suggestion->origin === NewsSuggestion::FORM ? [
                'name' => $suggestion->sender_name,
                'email' => $suggestion->sender_email,
                'organization' => $suggestion->sender_organization,
            ] : null,
            'news' => $suggestion->news ? ['id' => $suggestion->news->id, 'slug' => $suggestion->news->slug, 'title' => $suggestion->news->title, 'summary' => $suggestion->news->summary, 'category' => $suggestion->news->category, 'status' => $suggestion->news->status, 'on_social' => $suggestion->news->socialPosts()->exists()] : null,
            'reviewer' => $suggestion->reviewer?->name,
            'reviewed_at' => $suggestion->reviewed_at?->toIso8601String(),
            'host' => $suggestion->url ? Str::after((string) parse_url($suggestion->url, PHP_URL_HOST), 'www.') : null,
        ];
    }
}
