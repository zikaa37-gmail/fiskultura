<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\News;
use App\Services\Ai\NewsDrafter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class AdminNewsController extends Controller
{
    public function list(Request $request)
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in([News::DRAFT, News::PUBLISHED, 'scheduled'])],
            'category' => ['nullable', Rule::in(News::CATEGORIES)],
            'organization_id' => ['nullable', 'integer'],
            'organization' => ['nullable', 'string', 'max:100'],
            'umbrella' => ['nullable', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:100'],
            'year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'month' => ['nullable', 'integer', 'min:1', 'max:12'],
            'period' => ['nullable', Rule::in(News::PERIODS)],
            'search' => ['nullable', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = News::with(['organization', 'author', 'socialPosts'])
            ->when($filters['status'] ?? null, fn (Builder $query, string $status) => match ($status) {
                'scheduled' => $query->where('status', News::PUBLISHED)->where('published_at', '>', now()),
                News::PUBLISHED => $query->where('status', News::PUBLISHED)->where('published_at', '<=', now()),
                default => $query->where('status', $status),
            })
            ->when($filters['category'] ?? null, fn (Builder $query, string $category) => $query->where('category', $category))
            ->when($filters['organization_id'] ?? null, fn (Builder $query, int $id) => $query->where('organization_id', $id))
            ->when($filters['organization'] ?? null, fn (Builder $query, string $slug) => $query->whereHas('organization', fn (Builder $organization) => $organization->where('slug', $slug)))
            ->when($filters['umbrella'] ?? null, fn (Builder $query, string $slug) => $query->whereHas('organization', fn (Builder $organization) => $organization
                ->where('slug', $slug)
                ->orWhereHas('parent', fn (Builder $parent) => $parent->where('slug', $slug))))
            ->when($filters['district'] ?? null, fn (Builder $query, string $district) => $query->whereHas('organization', fn (Builder $organization) => $organization->where('district', $district)))
            ->when($filters['year'] ?? null, fn (Builder $query, int $year) => $query->whereYear('sort_at', $year))
            ->period($filters['period'] ?? null, $filters['month'] ?? null)
            ->when($filters['search'] ?? null, fn (Builder $query, string $search) => $query->where(fn (Builder $inner) => $inner
                ->where('title', 'like', "%{$search}%")
                ->orWhere('summary', 'like', "%{$search}%")))
            ->orderByRaw('case when status = ? then 0 else 1 end', [News::DRAFT])
            ->newestFirst()
            ->paginate($filters['per_page'] ?? 25, page: $filters['page'] ?? 1);

        return response()->json([
            'counts' => [
                News::DRAFT => News::where('status', News::DRAFT)->count(),
                News::PUBLISHED => News::where('status', News::PUBLISHED)->where('published_at', '<=', now())->count(),
                'scheduled' => News::where('status', News::PUBLISHED)->where('published_at', '>', now())->count(),
                'empty_drafts' => self::emptyDrafts()->count(),
            ],
            'data' => $page->getCollection()->map(fn (News $news) => $this->present($news))->values(),
            'meta' => [
                'page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
            ],
        ]);
    }

    public function show(News $news)
    {
        return response()->json($this->present($news->load(['organization', 'author'])));
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $news = News::create([
            ...$data,
            'slug' => News::uniqueSlug($data['slug'] ?? $data['title']),
            'author_id' => $request->user()->id,
            'published_by' => $data['status'] === News::PUBLISHED ? $request->user()->id : null,
            'published_at' => $this->publishedAt($data),
        ]);

        return response()->json($this->present($news->load(['organization', 'author'])), 201);
    }

    public function update(Request $request, News $news)
    {
        $data = $this->validated($request, $news);

        $publishing = $data['status'] === News::PUBLISHED && $news->status !== News::PUBLISHED;
        $news->update([
            ...$data,
            'slug' => isset($data['slug']) && $data['slug'] !== $news->slug ? News::uniqueSlug($data['slug'], $news->id) : $news->slug,
            'published_at' => $this->publishedAt($data, $news),
        ]);
        if ($publishing) {
            $news->forceFill(['published_by' => $request->user()->id])->save();
        }

        return response()->json($this->present($news->fresh(['organization', 'author'])));
    }

    public function write(News $news, NewsDrafter $drafter)
    {
        $changes = $drafter->fillNews($news);

        return response()->json([...$this->present($news->fresh(['organization', 'author'])), 'filled' => array_keys($changes)]);
    }

    public function publish(Request $request, News $news)
    {
        if (trim((string) $news->summary) === '') {
            return response()->json(['message' => 'Vest nema sažetak. Otvorite je, dopunite i objavite.'], 422);
        }
        $news->forceFill(['status' => News::PUBLISHED, 'published_at' => $news->published_at ?? now(), 'published_by' => $news->status === News::PUBLISHED ? $news->published_by : $request->user()->id])->save();

        return response()->json($this->present($news->fresh(['organization', 'author'])));
    }

    public function feature(Request $request, News $news)
    {
        $data = $request->validate(['featured' => ['required', 'boolean']]);
        $news->forceFill(['featured' => $data['featured']])->save();

        return response()->json($this->present($news->fresh(['organization', 'author'])));
    }

    public function destroy(News $news)
    {
        $news->delete();

        return response()->json(['message' => 'Vest je obrisana.']);
    }

    private function validated(Request $request, ?News $news = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:140', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/'],
            'summary' => ['required', 'string', 'max:1000'],
            'body' => ['nullable', 'string', 'max:50000'],
            'category' => ['required', Rule::in(News::CATEGORIES)],
            'audience_level' => ['nullable', Rule::in(News::LEVELS)],
            'audience_district' => ['nullable', 'string', 'max:120'],
            'organization_id' => ['nullable', 'integer', 'exists:organizations,id'],
            'source_url' => ['nullable', 'url', 'max:500'],
            'source_type' => ['nullable', Rule::in(News::SOURCE_TYPES)],
            'source_published_at' => ['nullable', 'required_with:source_url', 'date'],
            'status' => ['required', Rule::in([News::DRAFT, News::PUBLISHED])],
            'featured' => ['boolean'],
        ], [
            'slug.regex' => 'Adresa sme da sadrži samo mala slova bez kvačica, brojeve i crtice.',
            'source_published_at.required_with' => 'Upišite datum objave na izvoru: po njemu se vesti ređaju.',
        ]);
    }

    private function publishedAt(array $data, ?News $news = null): ?Carbon
    {
        if ($data['status'] === News::PUBLISHED) {
            return $news?->published_at ?? now();
        }

        return $news?->published_at;
    }

    public static function emptyDrafts(): Builder
    {
        return News::where('status', News::DRAFT)->where(function (Builder $query) {
            $query->whereNull('summary')->orWhere('summary', '')->orWhereNull('body')->orWhere('body', '');
            foreach (NewsDrafter::thinPhrases() as $phrase) {
                $query->orWhere('body', 'like', "%{$phrase}%")->orWhere('summary', 'like', "%{$phrase}%");
            }
        });
    }

    private function social(News $news): ?array
    {
        $posts = $news->relationLoaded('socialPosts') ? $news->socialPosts : $news->socialPosts()->get();
        $post = $posts->sortByDesc('id')->first();
        if (! $post) {
            return null;
        }

        return [
            'status' => $post->status,
            'networks' => $post->networks ?? ['instagram'],
            'facebook_status' => $post->facebook_status,
            'scheduled_at' => $post->scheduled_at?->toIso8601String(),
            'published_at' => $post->published_at?->toIso8601String(),
        ];
    }

    private function present(News $news): array
    {
        return [
            'id' => $news->id,
            'slug' => $news->slug,
            'title' => $news->title,
            'summary' => $news->summary,
            'body' => $news->body,
            'category' => $news->category,
            'audience_level' => $news->audience_level,
            'audience_district' => $news->audience_district,
            'service_queued_at' => $news->service_queued_at?->toIso8601String(),
            'organization_id' => $news->organization_id,
            'organization' => $news->organization ? ['slug' => $news->organization->slug, 'name' => $news->organization->name, 'short_name' => $news->organization->short_name] : null,
            'source_url' => $news->source_url,
            'source_type' => $news->source_type,
            'source_published_at' => $news->source_published_at?->toDateString(),
            'extra_sources' => $news->extra_sources ?? [],
            'status' => $news->status,
            'is_visible' => $news->status === News::PUBLISHED && $news->published_at !== null && $news->published_at->lte(now()),
            'published_at' => $news->published_at?->toIso8601String(),
            'featured' => $news->featured,
            'author' => $news->author?->name,
            'social' => $this->social($news),
            'updated_at' => $news->updated_at?->toIso8601String(),
        ];
    }
}
