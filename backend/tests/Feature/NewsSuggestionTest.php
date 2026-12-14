<?php

namespace Tests\Feature;

use App\Mail\NewsSuggestionMail;
use App\Mail\NewsSuggestionsDigestMail;
use App\Models\InstagramPost;
use App\Models\News;
use App\Models\NewsSuggestion;
use App\Models\Organization;
use App\Models\OrganizationSource;
use App\Models\User;
use App\Models\UserNotification;
use App\Services\Ai\Assistant;
use App\Services\Ai\NewsDrafter;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\AuthenticatesWithJwt;
use Tests\TestCase;

class NewsSuggestionTest extends TestCase
{
    use AuthenticatesWithJwt;
    use RefreshDatabase;

    private User $editor;

    private object $ai;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(UserSeeder::class);
        $this->editor = User::where('email', 'urednik@fiskultura.test')->firstOrFail();
        Mail::fake();
        config(['notifications.suggestion_recipients' => ['Glavni@Example.com']]);
        $this->ai = new class implements Assistant
        {
            public array $prompts = [];

            public bool $on = true;

            public array $override = [];

            public function available(): bool
            {
                return $this->on;
            }

            public function json(string $system, string $prompt, array $schema): array
            {
                $this->prompts[] = $prompt;

                return ['title' => 'Plivanje: prijave za školsko takmičenje', 'summary' => 'Savez školskog sporta poziva škole da prijave plivače do 10. decembra.', 'body' => "Prijave su otvorene.\n\nRok je 10. decembar.", 'category' => 'takmicenje', 'relevant' => true, 'reason' => 'Školsko takmičenje.', ...$this->override];
            }

            public array $researched = [];

            public array $sources = [];

            public function researchJson(string $system, string $prompt, array $schema, int $maxUses = 10): array
            {
                $this->researched[] = $prompt;

                return [...$this->json($system, $prompt, $schema), 'sources' => $this->sources];
            }

            public function research(string $system, string $prompt): array
            {
                return ['text' => '', 'sources' => []];
            }
        };
        $this->app->instance(Assistant::class, $this->ai);
    }

    private function organization(array $overrides = []): Organization
    {
        return Organization::create([
            'slug' => 'upfk-test',
            'name' => 'UPFK Test',
            'short_name' => 'UPFK Test',
            'type' => 'strukovno-udruzenje',
            'level' => 'gradski',
            'status' => 'aktivno',
            'website' => 'https://upfk.example.org',
            'social' => [
                'facebook' => 'https://www.facebook.com/upfktest',
                'youtube' => 'https://www.youtube.com/channel/UCw-5HTUSgzClOw4VbnrRUnQ',
            ],
            ...$overrides,
        ]);
    }

    private function rss(array $items): string
    {
        $xml = '';
        foreach ($items as [$title, $link, $date]) {
            $xml .= "<item><title>{$title}</title><link>{$link}</link><pubDate>{$date}</pubDate><description><![CDATA[<p>Opis &amp; <b>detalji</b> objave.</p>]]></description></item>";
        }

        return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>UPFK</title>'.$xml.'</channel></rss>';
    }

    public function test_check_discovers_feed_and_queues_only_new_recent_items(): void
    {
        $recent = now()->subDays(3)->toRfc2822String();
        $old = now()->subDays(200)->toRfc2822String();
        Http::fake([
            'upfk.example.org/robots.txt' => Http::response("User-agent: *\nDisallow: /wp-admin/\n"),
            'upfk.example.org/feed/' => Http::response($this->rss([
                ['Seminar o igrama', 'https://upfk.example.org/seminar-o-igrama/', $recent],
                ['Stara vest', 'https://upfk.example.org/stara/', $old],
                ['Već objavljeno', 'https://www.upfk.example.org/vec-objavljeno', $recent],
            ])),
            'upfk.example.org*' => Http::response('<html><head><link rel="alternate" type="application/rss+xml" href="/feed/"></head></html>'),
        ]);
        $organization = $this->organization();
        News::create(['slug' => 'vec', 'title' => 'Već', 'summary' => 'x', 'category' => 'vest', 'status' => News::DRAFT, 'source_url' => 'https://upfk.example.org/vec-objavljeno/']);

        $this->artisan('sources:check')->assertSuccessful();

        $sources = OrganizationSource::where('organization_id', $organization->id)->get()->keyBy('type');
        $this->assertCount(3, $sources);
        $this->assertSame(OrganizationSource::MANUAL, $sources['facebook']->mode);
        $this->assertSame(OrganizationSource::MANUAL, $sources['youtube']->mode);
        $this->assertSame('https://upfk.example.org/feed/', $sources['sajt']->feed_url);
        $this->assertSame('ok', $sources['sajt']->last_status);
        $this->assertSame(['Seminar o igrama'], NewsSuggestion::pluck('title')->all());
        $this->assertSame('Opis & detalji objave.', NewsSuggestion::where('title', 'Seminar o igrama')->value('excerpt'));
        $this->assertTrue(UserNotification::where('user_id', $this->editor->id)->where('kind', 'news_suggestion')->exists());
        $suggestion = NewsSuggestion::firstOrFail();
        $this->assertSame(NewsSuggestion::DRAFT_READY, $suggestion->draft_status);
        $this->assertSame('takmicenje', $suggestion->category);
        $this->assertNotNull($suggestion->notified_at);
        Mail::assertSent(NewsSuggestionsDigestMail::class, fn (NewsSuggestionsDigestMail $mail) => $mail->hasTo($this->editor->email) && $mail->hasTo('glavni@example.com'));

        $this->artisan('sources:check')->assertSuccessful();
        $this->assertSame(1, NewsSuggestion::count());
        Mail::assertSentCount(1);
        $this->assertSame(3, OrganizationSource::count());
    }

    public function test_draft_published_from_edit_form_leaves_drafts(): void
    {
        $organization = $this->organization();
        $suggestion = NewsSuggestion::create(['organization_id' => $organization->id, 'origin' => NewsSuggestion::FEED, 'title' => 'Seminar o igrama', 'url' => 'https://upfk.example.org/seminar', 'url_hash' => NewsSuggestion::hashUrl('https://upfk.example.org/seminar'), 'published_on' => '2026-11-20']);
        $newsId = $this->withJwt($this->editor)->postJson("/api/admin/news-suggestions/{$suggestion->id}/accept")->assertCreated()->json('news_id');
        $news = $this->withJwt($this->editor)->getJson("/api/admin/news/{$newsId}")->json();

        $payload = collect($news)->only(['title', 'summary', 'body', 'category', 'audience_level', 'audience_district', 'organization_id', 'source_url', 'source_type', 'source_published_at', 'featured', 'slug'])->all();
        $this->withJwt($this->editor)->patchJson("/api/admin/news/{$newsId}", [...$payload, 'status' => News::PUBLISHED])
            ->assertOk()
            ->assertJsonPath('status', News::PUBLISHED)
            ->assertJsonPath('is_visible', true);

        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list', ['status' => 'drafts'])->assertJsonPath('meta.total', 0)->assertJsonPath('counts.drafts', 0);
        $this->withJwt($this->editor)->getJson('/api/admin/news-suggestions/pending')->assertJsonPath('drafts', 0);
        $this->assertSame($this->editor->id, News::find($newsId)->published_by);
    }

    public function test_dismissing_a_draft_deletes_the_draft_news(): void
    {
        $suggestion = NewsSuggestion::create(['organization_id' => $this->organization()->id, 'origin' => NewsSuggestion::FEED, 'title' => 'Konkurs', 'url' => 'https://upfk.example.org/konkurs', 'url_hash' => NewsSuggestion::hashUrl('https://upfk.example.org/konkurs')]);
        $newsId = $this->withJwt($this->editor)->postJson("/api/admin/news-suggestions/{$suggestion->id}/accept")->assertCreated()->json('news_id');

        $this->withJwt($this->editor)->patchJson("/api/admin/news-suggestions/{$suggestion->id}", ['status' => 'dismissed'])
            ->assertOk()
            ->assertJsonPath('status', 'dismissed')
            ->assertJsonPath('news', null);

        $this->assertNull(News::find($newsId));
        $this->withJwt($this->editor)->getJson('/api/admin/news-suggestions/pending')->assertJsonPath('drafts', 0);
        $this->withJwt($this->editor)->patchJson("/api/admin/news-suggestions/{$suggestion->id}", ['status' => 'new'])->assertOk()->assertJsonPath('status', 'new');
    }

    public function test_organization_without_news_sources_is_not_read(): void
    {
        $organization = $this->organization(['news_sources' => false]);
        OrganizationSource::create(['organization_id' => $organization->id, 'type' => 'sajt', 'url' => 'https://upfk.example.org', 'mode' => OrganizationSource::AUTO]);
        Http::fake();

        $this->artisan('sources:check')->assertSuccessful();

        Http::assertNothingSent();
        $this->assertSame(0, OrganizationSource::syncFor($organization));
        $this->assertSame(0, NewsSuggestion::count());
    }

    public function test_news_are_ordered_by_the_date_on_their_source(): void
    {
        $base = ['summary' => 'x', 'category' => 'vest', 'status' => News::PUBLISHED, 'featured' => false];
        News::query()->update(['featured' => false]);
        $older = News::create([...$base, 'slug' => 'izvor-stariji', 'title' => 'Stariji na izvoru', 'source_url' => 'https://a.example.org/1', 'source_published_at' => now()->subDays(20), 'published_at' => now()->subMinute()]);
        $newer = News::create([...$base, 'slug' => 'izvor-noviji', 'title' => 'Noviji na izvoru', 'source_url' => 'https://a.example.org/2', 'source_published_at' => now()->subDay(), 'published_at' => now()->subHours(3)]);

        $slugs = array_column($this->postJson('/api/news/list', ['per_page' => 50])->assertOk()->json('data'), 'slug');

        $this->assertLessThan(array_search($older->slug, $slugs, true), array_search($newer->slug, $slugs, true));
        $this->assertSame(now()->subDays(20)->toDateString(), $older->fresh()->sort_at->toDateString());
    }

    public function test_similar_suggestion_from_same_organization_is_marked(): void
    {
        $organization = $this->organization();
        $make = fn (string $title, string $slug, string $day) => NewsSuggestion::create(['organization_id' => $organization->id, 'origin' => NewsSuggestion::FEED, 'title' => $title, 'url' => "https://upfk.example.org/{$slug}", 'url_hash' => NewsSuggestion::hashUrl("https://upfk.example.org/{$slug}"), 'published_on' => $day]);
        $boys = $make('ODBOJKA – ZAVRŠNICA TAKMIČENJA UČENIKA 7. I 8. RAZREDA I DODELA MEDALJA', 'ucenika', now()->subDays(2)->toDateString());
        $girls = $make('ODBOJKA – ZAVRŠNICA TAKMIČENJA UČENICA 7. I 8. RAZREDA I DODELA MEDALJA', 'ucenica', now()->subDays(2)->toDateString());
        $other = $make('Opštinsko takmičenje iz košarke', 'kosarka', now()->subDays(2)->toDateString());
        $make('Opštinsko takmičenje iz odbojke', 'odbojka', now()->subDays(3)->toDateString());

        $rows = collect($this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list')->assertOk()->json('data'))->keyBy('id');

        $this->assertSame($girls->id, $rows[$boys->id]['similar']['id']);
        $this->assertSame($boys->id, $rows[$girls->id]['similar']['id']);
        $this->assertNull($rows[$other->id]['similar']);
    }

    public function test_summary_about_who_published_is_thin(): void
    {
        $this->assertTrue(NewsDrafter::isThin('Beogradska asocijacija za školski sport objavila je prilog o završnici takmičenja u odbojci.'));
        $this->assertTrue(NewsDrafter::isThin('Savez je objavio informacije o prijavama.'));
        $this->assertFalse(NewsDrafter::isThin('Ministarstvo prosvete je objavilo konkurs za nastavnike, prijave traju do 15. decembra.'));
        $this->assertFalse(NewsDrafter::isThin('Završnica takmičenja u odbojci održana je 26. novembra u Beogradu.'));
    }

    public function test_robots_disallow_and_missing_feed_are_recorded(): void
    {
        Http::fake([
            'upfk.example.org/robots.txt' => Http::response("User-agent: *\nDisallow: /feed\n"),
            'upfk.example.org/feed/' => Http::response($this->rss([['Vest', 'https://upfk.example.org/vest', now()->toRfc2822String()]])),
            'upfk.example.org*' => Http::response('<html></html>'),
            'drugi.example.org/feed/' => Http::response('', 404),
            'drugi.example.org*' => Http::response('<html>bez fida</html>'),
        ]);
        $this->organization(['social' => []]);
        $this->organization(['slug' => 'drugi', 'name' => 'Drugi', 'website' => 'https://drugi.example.org', 'social' => []]);

        $this->artisan('sources:check')->assertSuccessful();

        $this->assertSame(['https://drugi.example.org' => 'no_feed', 'https://upfk.example.org' => 'blocked'], OrganizationSource::orderBy('url')->pluck('last_status', 'url')->all());
        $this->assertSame(0, NewsSuggestion::count());
    }

    public function test_public_form_validates_and_notifies_editors(): void
    {
        $this->postJson('/api/news-suggestions', ['sender_name' => 'Ana', 'sender_email' => 'ana@example.com', 'title' => 'Kros u Kraljevu'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['sender_organization', 'excerpt']);
        $this->postJson('/api/news-suggestions', ['sender_name' => 'Ana', 'sender_email' => 'ana@example.com', 'sender_organization' => 'DPFK Kraljevo', 'title' => 'Kros u Kraljevu', 'excerpt' => 'Opis', 'website' => 'bot'])
            ->assertCreated();
        $this->assertSame(0, NewsSuggestion::count());

        $payload = ['sender_name' => 'Ana', 'sender_email' => 'Ana@Example.com', 'sender_organization' => 'DPFK Kraljevo', 'title' => 'Kros u Kraljevu', 'url' => 'https://dpfk.example.org/kros'];
        $this->postJson('/api/news-suggestions', $payload)->assertCreated();
        $this->postJson('/api/news-suggestions', $payload)->assertOk();

        $this->assertSame(1, NewsSuggestion::count());
        $this->assertSame('ana@example.com', NewsSuggestion::value('sender_email'));
        Mail::assertSent(NewsSuggestionMail::class, fn (NewsSuggestionMail $mail) => $mail->hasTo($this->editor->email) && $mail->hasTo('glavni@example.com') && $mail->hasReplyTo('ana@example.com'));
        $this->assertSame(NewsSuggestion::DRAFT_READY, NewsSuggestion::value('draft_status'));
        $this->artisan('suggestions:draft')->assertSuccessful();
        Mail::assertNotSent(NewsSuggestionsDigestMail::class);
        $this->assertTrue(UserNotification::where('user_id', $this->editor->id)->where('kind', 'news_suggestion')->exists());
    }

    public function test_editor_turns_suggestion_into_draft_or_dismisses_it(): void
    {
        $organization = $this->organization();
        $suggestion = NewsSuggestion::create(['organization_id' => $organization->id, 'origin' => NewsSuggestion::FEED, 'title' => 'Seminar o igrama', 'url' => 'https://upfk.example.org/seminar', 'url_hash' => NewsSuggestion::hashUrl('https://upfk.example.org/seminar'), 'published_on' => '2026-11-20']);
        $other = NewsSuggestion::create(['origin' => NewsSuggestion::FORM, 'title' => 'Kros', 'excerpt' => 'Opis', 'sender_name' => 'Ana', 'sender_email' => 'ana@example.com', 'sender_organization' => 'DPFK']);
        $user = User::where('email', 'korisnik@fiskultura.test')->firstOrFail();

        $this->withJwt($user)->postJson('/api/admin/news-suggestions/list')->assertForbidden();
        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.sender.email', 'ana@example.com')
            ->assertJsonPath('data.1.title', 'Seminar o igrama');

        $newsId = $this->withJwt($this->editor)->postJson("/api/admin/news-suggestions/{$suggestion->id}/accept")
            ->assertCreated()
            ->assertJsonPath('suggestion.news.status', News::DRAFT)
            ->json('news_id');
        $news = News::findOrFail($newsId);
        $this->assertSame(News::DRAFT, $news->status);
        $this->assertSame('Plivanje: prijave za školsko takmičenje', $news->title);
        $this->assertSame('Savez školskog sporta poziva škole da prijave plivače do 10. decembra.', $news->summary);
        $this->assertStringContainsString('Rok je 10. decembar.', $news->body);
        $this->assertSame('takmicenje', $news->category);
        $this->assertSame($organization->id, $news->organization_id);
        $this->assertSame('sajt', $news->source_type);
        $this->assertSame('2026-11-20', $news->source_published_at->toDateString());
        $this->assertSame(NewsSuggestion::ACCEPTED, $suggestion->fresh()->status);
        $this->withJwt($this->editor)->postJson("/api/admin/news-suggestions/{$suggestion->id}/accept")->assertOk()->assertJsonPath('news_id', $newsId);

        $this->withJwt($this->editor)->patchJson("/api/admin/news-suggestions/{$other->id}", ['status' => 'dismissed'])->assertOk()->assertJsonPath('status', 'dismissed');
        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list')->assertJsonPath('meta.total', 0)->assertJsonPath('counts.drafts', 1)->assertJsonPath('counts.accepted', 1);
        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list', ['status' => 'drafts'])->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.news.id', $newsId);
        $this->withJwt($this->editor)->getJson('/api/admin/news-suggestions/pending')->assertJsonPath('drafts', 1)->assertJsonPath('suggestions', 0);
        $this->withJwt($this->editor)->patchJson("/api/admin/news/{$newsId}/publish")->assertOk()->assertJsonPath('status', News::PUBLISHED)->assertJsonPath('is_visible', true);
        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list')->assertJsonPath('meta.total', 0);
        $this->withJwt($this->editor)->getJson("/api/admin/news/{$newsId}")->assertJsonPath('social', null);
        InstagramPost::create(['kind' => 'post', 'status' => 'published', 'scheduled_at' => now(), 'published_at' => now(), 'networks' => ['instagram', 'facebook'], 'facebook_status' => 'published', 'source_type' => 'news', 'source_id' => $newsId]);
        $this->withJwt($this->editor)->postJson('/api/admin/news/list')->assertJsonPath('data.0.social.status', 'published')->assertJsonPath('data.0.social.networks.1', 'facebook');
        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list', ['status' => 'dismissed'])->assertJsonPath('data.0.title', 'Kros');
        $this->withJwt($this->editor)->patchJson("/api/admin/news-suggestions/{$other->id}", ['status' => 'new'])->assertOk()->assertJsonPath('reviewer', null);
    }

    public function test_editor_manages_sources(): void
    {
        $organization = $this->organization(['social' => []]);
        $payload = ['organization_id' => $organization->id, 'type' => 'facebook', 'url' => 'https://www.facebook.com/upfktest', 'mode' => 'auto'];

        $this->withJwt($this->editor)->postJson('/api/admin/sources', $payload)->assertUnprocessable()->assertJsonValidationErrors('mode');
        $id = $this->withJwt($this->editor)->postJson('/api/admin/sources', [...$payload, 'mode' => 'manual'])->assertCreated()->json('id');
        $this->withJwt($this->editor)->postJson('/api/admin/sources', [...$payload, 'mode' => 'manual'])->assertUnprocessable()->assertJsonValidationErrors('url');
        $this->withJwt($this->editor)->patchJson("/api/admin/sources/{$id}", ['organization_id' => $organization->id, 'type' => 'youtube', 'url' => 'https://www.youtube.com/channel/UCw-5HTUSgzClOw4VbnrRUnQ', 'mode' => 'auto'])
            ->assertOk()
            ->assertJsonPath('type', 'youtube');
        $this->withJwt($this->editor)->getJson('/api/admin/sources')->assertOk()->assertJsonCount(1)->assertJsonPath('0.organization.slug', 'upfk-test');
        $this->withJwt($this->editor)->deleteJson("/api/admin/sources/{$id}")->assertOk();
        $this->assertSame(0, OrganizationSource::count());
    }

    public function test_excerpt_drops_repeated_download_links(): void
    {
        $this->assertNull(NewsSuggestion::cleanExcerpt('Преузмите фајл Преузмите фајл Преузмите фајл Преузмите фајл'));
        $this->assertSame('Prijave su otvorene do 10. decembra.', NewsSuggestion::cleanExcerpt('<p>Prijave su otvorene do 10. decembra.</p> Opširnije »'));
        $this->assertSame('Prijave do 10. decembra za sve škole', NewsSuggestion::cleanExcerpt('Prijave Prijave Prijave do 10. decembra za sve škole'));
    }

    public function test_without_ai_draft_falls_back_to_latin_title(): void
    {
        $this->ai->on = false;
        $suggestion = NewsSuggestion::create(['origin' => NewsSuggestion::FEED, 'title' => 'Пливање – ИНФОРМАЦИЈЕ И ПРИЈАВЕ', 'url' => 'https://bass.example.org/plivanje', 'draft_status' => NewsSuggestion::DRAFT_PENDING]);
        Http::fake(['*' => Http::response('<html><body><a>Преузмите фајл</a></body></html>', 200, ['Content-Type' => 'text/html'])]);

        $newsId = $this->withJwt($this->editor)->postJson("/api/admin/news-suggestions/{$suggestion->id}/accept")->assertCreated()->json('news_id');

        $news = News::findOrFail($newsId);
        $this->assertSame('Plivanje – informacije i prijave', $news->title);
        $this->assertStringContainsString('Plivanje – informacije i prijave', $news->summary);
        $this->assertSame([], $this->ai->prompts);
    }

    public function test_irrelevant_suggestions_are_set_aside_and_skip_the_mail(): void
    {
        $this->ai->override = ['relevant' => false, 'reason' => 'Uverenja za obuku iz digitalnog sveta, ne tiče se fizičkog.'];
        $suggestion = NewsSuggestion::create(['origin' => NewsSuggestion::FEED, 'title' => 'Уверења за полазнике обуке Дигитални свет', 'url' => 'https://zuov.example.org/uverenja', 'draft_status' => NewsSuggestion::DRAFT_PENDING]);
        Http::fake(['*' => Http::response('', 404)]);

        $this->artisan('suggestions:draft')->assertSuccessful();

        $suggestion->refresh();
        $this->assertFalse($suggestion->relevant);
        $this->assertNotNull($suggestion->notified_at);
        Mail::assertNotSent(NewsSuggestionsDigestMail::class);
        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list')->assertJsonPath('meta.total', 0)->assertJsonPath('counts.irrelevant', 1);
        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list', ['status' => 'irrelevant'])
            ->assertJsonPath('data.0.relevance_reason', 'Uverenja za obuku iz digitalnog sveta, ne tiče se fizičkog.');

        $this->withJwt($this->editor)->patchJson("/api/admin/news-suggestions/{$suggestion->id}", ['relevant' => true])->assertOk()->assertJsonPath('relevant', true);
        $this->withJwt($this->editor)->postJson('/api/admin/news-suggestions/list')->assertJsonPath('meta.total', 1);
    }

    public function test_pending_count_for_badge_and_remote_count_with_token(): void
    {
        NewsSuggestion::create(['origin' => NewsSuggestion::FEED, 'title' => 'Kros', 'url' => 'https://a.example.org/kros']);
        config(['notifications.suggestions_count_token' => 'tajna', 'notifications.remote_suggestions_url' => 'https://prod.example.org']);
        Http::fake(['prod.example.org/api/public/news-suggestions/count' => Http::response(['open' => 14])]);

        $this->getJson('/api/public/news-suggestions/count')->assertNotFound();
        $this->getJson('/api/public/news-suggestions/count', ['X-Suggestions-Token' => 'pogresna'])->assertNotFound();
        $this->getJson('/api/public/news-suggestions/count', ['X-Suggestions-Token' => 'tajna'])->assertOk()->assertExactJson(['open' => 1]);

        $this->withJwt(User::where('email', 'korisnik@fiskultura.test')->firstOrFail())->getJson('/api/admin/news-suggestions/pending')->assertForbidden();
        $this->withJwt($this->editor)->getJson('/api/admin/news-suggestions/pending')
            ->assertOk()
            ->assertJsonPath('open', 1)
            ->assertJsonPath('remote.open', 14)
            ->assertJsonPath('remote.url', 'https://prod.example.org/admin/predlozi');
        Http::assertSent(fn ($request) => $request->hasHeader('X-Suggestions-Token', 'tajna'));
    }

    public function test_empty_drafts_get_text_without_touching_existing_text(): void
    {
        $empty = News::create(['slug' => 'basket', 'title' => 'Баскет 3 на 3 – ИНФОРМАЦИЈЕ И ПРИЈАВЕ', 'summary' => '', 'category' => 'vest', 'status' => News::DRAFT, 'source_url' => 'https://bass.example.org/basket']);
        $own = News::create(['slug' => 'nasa', 'title' => 'Naša vest', 'summary' => 'Naš sažetak.', 'body' => 'Naš tekst.', 'category' => 'vest', 'status' => News::DRAFT]);
        Http::fake(['*' => Http::response('', 404)]);

        $this->withJwt($this->editor)->postJson('/api/admin/news/list', ['status' => 'draft'])->assertJsonPath('counts.draft', 2)->assertJsonPath('counts.empty_drafts', 1);
        $this->artisan('news:fill-drafts')->assertSuccessful();

        $empty->refresh();
        $this->assertSame('Plivanje: prijave za školsko takmičenje', $empty->title);
        $this->assertSame('Savez školskog sporta poziva škole da prijave plivače do 10. decembra.', $empty->summary);
        $this->assertStringContainsString('Rok je 10. decembar.', $empty->body);
        $this->assertSame('takmicenje', $empty->category);
        $this->assertSame('Naš sažetak.', $own->fresh()->summary);
        $this->assertSame('Naš tekst.', $own->fresh()->body);

        $partial = News::create(['slug' => 'delimicna', 'title' => 'Seminar o igrama', 'summary' => 'Urednikov sažetak.', 'category' => 'seminar', 'status' => News::DRAFT]);
        $this->withJwt($this->editor)->postJson("/api/admin/news/{$partial->id}/write")
            ->assertOk()
            ->assertJsonPath('summary', 'Urednikov sažetak.')
            ->assertJsonPath('title', 'Seminar o igrama')
            ->assertJsonPath('filled', ['body']);
    }

    public function test_thin_source_is_researched_and_extra_sources_are_credited(): void
    {
        Http::fake(['*' => Http::response('<html><body><h1>Basket 3 na 3</h1></body></html>', 200, ['Content-Type' => 'text/html'])]);
        $this->ai->sources = [
            ['title' => 'Savez za školski sport Srbije', 'url' => 'https://oss.example.rs/basket-rezultati'],
            ['title' => 'Hrvatski portal', 'url' => 'https://skolski.example.hr/basket'],
            ['title' => 'Bez adrese', 'url' => 'nije-link'],
        ];
        $suggestion = NewsSuggestion::create(['organization_id' => $this->organization()->id, 'origin' => NewsSuggestion::FEED, 'title' => 'Basket 3 na 3', 'url' => 'https://upfk.example.org/basket', 'url_hash' => NewsSuggestion::hashUrl('https://upfk.example.org/basket')]);

        $this->withJwt($this->editor)->postJson("/api/admin/news-suggestions/{$suggestion->id}/accept")->assertCreated();

        $this->assertCount(1, $this->ai->researched);
        $news = News::firstOrFail();
        $this->assertEquals([['title' => 'Savez za školski sport Srbije', 'url' => 'https://oss.example.rs/basket-rezultati']], $news->extra_sources);
        $this->getJson("/api/news/{$news->slug}")->assertNotFound();
        $news->forceFill(['status' => News::PUBLISHED, 'published_at' => now()->subMinute()])->save();
        $this->getJson("/api/news/{$news->slug}")->assertOk()->assertJsonPath('source.extra.0.url', 'https://oss.example.rs/basket-rezultati');
        $this->get('/rss.xml')->assertOk()->assertSee('Izvor: UPFK Test — https://upfk.example.org/basket', false);
    }

    public function test_text_about_the_source_is_rewritten(): void
    {
        Http::fake(['*' => Http::response('', 404)]);
        $thin = News::create(['slug' => 'tanka', 'title' => 'Rezultati', 'summary' => 'Objavljeni su rezultati.', 'body' => 'Objava sadrži samo naslov, bez rezultata i drugih detalja, pa sve dodatne informacije treba potražiti u izvoru.', 'category' => 'vest', 'status' => News::DRAFT]);

        $this->withJwt($this->editor)->postJson('/api/admin/news/list', ['status' => 'draft'])->assertJsonPath('counts.empty_drafts', 1);
        $this->artisan('news:fill-drafts')->assertSuccessful();

        $this->assertStringContainsString('Rok je 10. decembar.', $thin->fresh()->body);
        $this->assertSame('Objavljeni su rezultati.', $thin->fresh()->summary);

        $this->ai->override = ['body' => 'Detalji nisu navedeni u objavi.'];
        $other = News::create(['slug' => 'druga', 'title' => 'Seminar', 'summary' => 'Seminar.', 'category' => 'vest', 'status' => News::DRAFT]);
        $this->artisan('news:fill-drafts')->assertSuccessful();
        $this->assertStringNotContainsString('nisu navedeni', (string) $other->fresh()->body);
    }
}
