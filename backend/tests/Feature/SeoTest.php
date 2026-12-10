<?php

namespace Tests\Feature;

use App\Http\Controllers\SeoController;
use App\Models\News;
use App\Models\Organization;
use App\Models\Question;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ContentSeeder::class);
        config(['app.frontend_url' => 'https://fiskultura.rs']);
    }

    public function test_routes_list_only_public_content_for_prerender(): void
    {
        $draft = News::create(['slug' => 'nacrt-vesti', 'title' => 'Nacrt', 'summary' => 'x', 'category' => 'vest', 'status' => News::DRAFT]);
        $future = News::create(['slug' => 'buduca-vest', 'title' => 'Buduća', 'summary' => 'x', 'category' => 'vest', 'status' => News::PUBLISHED, 'published_at' => now()->addDay()]);
        $pending = Question::create(['slug' => 'na-cekanju', 'category' => 'ostalo', 'title' => 'Na čekanju']);

        $routes = $this->getJson('/api/seo/routes')->assertOk()->json();

        $this->assertCount(News::visible()->count(), $routes['news']);
        $this->assertCount(Organization::count(), $routes['organizations']);
        $this->assertCount(Question::visible()->count(), $routes['questions']);
        $slugs = array_column([...$routes['news'], ...$routes['questions']], 'slug');
        foreach ([$draft->slug, $future->slug, $pending->slug] as $hidden) {
            $this->assertNotContains($hidden, $slugs);
        }
    }

    public function test_sitemap_has_static_pages_and_public_details_but_not_members_only_questions(): void
    {
        $response = $this->get('/sitemap.xml')->assertOk()->assertHeader('Content-Type', 'application/xml; charset=UTF-8');

        $xml = simplexml_load_string($response->getContent());
        $locations = [];
        foreach ($xml->url as $url) {
            $locations[] = (string) $url->loc;
        }

        $this->assertContains('https://fiskultura.rs/', $locations);
        $this->assertContains('https://fiskultura.rs/pitanja', $locations);
        $news = News::visible()->first();
        $this->assertContains("https://fiskultura.rs/vesti/{$news->slug}", $locations);
        $this->assertContains('https://fiskultura.rs/udruzenja/sspfvs', $locations);
        $staticPages = array_filter(array_keys(SeoController::STATIC_PAGES), fn (string $path) => ! SeoController::membersOnlySubpage($path));
        $this->assertSame(count($staticPages) + News::visible()->count() + Organization::indexable()->count(), count($locations));
        $this->assertContains('https://fiskultura.rs/ishodi', $locations);
        $this->assertContains('https://fiskultura.rs/sportovi', $locations);
        $this->assertEmpty(array_filter($locations, fn (string $location) => preg_match('#/(ishodi|sportovi)/#', $location)));
        $this->assertEmpty(array_filter($locations, fn (string $location) => str_contains($location, '/pitanja/')));
        $this->assertStringNotContainsString('/admin', $response->getContent());
    }

    public function test_organizations_without_site_contact_news_or_members_stay_out_of_sitemap(): void
    {
        $empty = Organization::create(['slug' => 'prazno-drustvo', 'name' => 'Prazno društvo', 'type' => 'strukovno-udruzenje', 'level' => 'gradski', 'status' => 'nepoznato']);
        $withSite = Organization::create(['slug' => 'drustvo-sa-sajtom', 'name' => 'Društvo sa sajtom', 'type' => 'strukovno-udruzenje', 'level' => 'gradski', 'status' => 'aktivno', 'website' => 'https://primer.rs']);

        $content = $this->get('/sitemap.xml')->assertOk()->getContent();

        $this->assertStringNotContainsString('/udruzenja/prazno-drustvo<', $content);
        $this->assertStringContainsString('/udruzenja/drustvo-sa-sajtom<', $content);
        $this->assertContains('prazno-drustvo', array_column($this->getJson('/api/seo/routes')->json('organizations'), 'slug'));
        $this->getJson('/api/organizations/prazno-drustvo')->assertOk()->assertJsonPath('indexable', false);
        $this->getJson('/api/organizations/drustvo-sa-sajtom')->assertOk()->assertJsonPath('indexable', true);
        $this->assertFalse($empty->isIndexable());
        $this->assertTrue($withSite->isIndexable());
    }

    public function test_rss_lists_newest_public_news_with_absolute_links(): void
    {
        $this->travel(5)->minutes();
        $draft = News::create(['slug' => 'nacrt-rss', 'title' => 'Nacrt', 'summary' => 'x', 'category' => 'vest', 'status' => News::DRAFT]);
        $future = News::create(['slug' => 'buduca-rss', 'title' => 'Buduća', 'summary' => 'x', 'category' => 'vest', 'status' => News::PUBLISHED, 'published_at' => now()->addDay()]);
        $newest = News::create(['slug' => 'najnovija-rss', 'title' => 'Najnovija & prva', 'summary' => 'Kratko <b>o</b> vesti', 'category' => 'takmicenje', 'status' => News::PUBLISHED, 'published_at' => now()]);

        $response = $this->get('/rss.xml')->assertOk()->assertHeader('Content-Type', 'application/rss+xml; charset=UTF-8');

        $xml = simplexml_load_string($response->getContent());
        $this->assertSame('2.0', (string) $xml['version']);
        $links = [];
        foreach ($xml->channel->item as $item) {
            $links[] = (string) $item->link;
        }
        $this->assertSame('https://fiskultura.rs/vesti/najnovija-rss', $links[0]);
        $this->assertSame('Najnovija & prva', (string) $xml->channel->item[0]->title);
        $this->assertSame('Kratko <b>o</b> vesti', (string) $xml->channel->item[0]->description);
        $this->assertSame('Takmičenja', (string) $xml->channel->item[0]->category);
        $this->assertCount(min(30, News::visible()->count()), $links);
        $this->assertNotContains("https://fiskultura.rs/vesti/{$draft->slug}", $links);
        $this->assertNotContains("https://fiskultura.rs/vesti/{$future->slug}", $links);
    }
}
