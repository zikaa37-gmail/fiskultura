<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Services\Ai\Assistant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SchoolWebsiteTest extends TestCase
{
    use RefreshDatabase;

    public function test_ai_finds_certain_serbian_school_websites_and_reads_email(): void
    {
        $sure = Institution::create(['type' => 'osnovna', 'name' => 'OŠ „Vuk Karadžić”', 'place' => 'Čačak', 'region' => 'Srbija']);
        $unsure = Institution::create(['type' => 'osnovna', 'name' => 'OŠ „Sveti Sava”', 'place' => 'Beograd', 'region' => 'Srbija']);
        $foreign = Institution::create(['type' => 'srednja', 'name' => 'Gimnazija', 'place' => 'Kraljevo', 'region' => 'Srbija']);
        $social = Institution::create(['type' => 'srednja', 'name' => 'Tehnička škola', 'place' => 'Niš', 'region' => 'Srbija']);
        $done = Institution::create(['type' => 'osnovna', 'name' => 'OŠ „Njegoš”', 'place' => 'Niš', 'region' => 'Srbija', 'email' => 'skola@njegos.test']);

        $ai = new class implements Assistant
        {
            public array $prompts = [];

            public array $answer = [];

            public function available(): bool
            {
                return true;
            }

            public function json(string $system, string $prompt, array $schema): array
            {
                return [];
            }

            public function research(string $system, string $prompt): array
            {
                return [];
            }

            public function researchJson(string $system, string $prompt, array $schema, int $maxUses = 10): array
            {
                $this->prompts[] = $prompt;

                return ['schools' => $this->answer];
            }
        };
        $ai->answer = [
            ['id' => $sure->id, 'website' => 'osvukcacak.edu.rs', 'email' => '', 'certain' => true],
            ['id' => $unsure->id, 'website' => 'https://svetisava.edu.rs', 'email' => 'skola@svetisava.edu.rs', 'certain' => false],
            ['id' => $foreign->id, 'website' => 'https://gimnazija.example.hr', 'email' => '', 'certain' => true],
            ['id' => $social->id, 'website' => 'https://www.facebook.com/tehnicka', 'email' => '', 'certain' => true],
        ];
        $this->app->instance(Assistant::class, $ai);
        Http::fake([
            'osvukcacak.edu.rs/robots.txt' => Http::response('', 404),
            'osvukcacak.edu.rs*' => Http::response('<html><body><p>Sekretar škole: <a href="mailto:sekretar@osvukcacak.edu.rs">sekretar@osvukcacak.edu.rs</a></p></body></html>', 200, ['Content-Type' => 'text/html']),
            '*' => Http::response('', 404),
        ]);

        $this->artisan('institutions:find-websites')->assertSuccessful();

        $this->assertCount(1, $ai->prompts);
        $this->assertStringNotContainsString('Njegoš', $ai->prompts[0]);
        $sure->refresh();
        $this->assertSame(['https://osvukcacak.edu.rs', 'sekretar@osvukcacak.edu.rs', 'sajt'], [$sure->website, $sure->email, $sure->email_source]);
        $this->assertNull($unsure->fresh()->website);
        $this->assertNull($unsure->fresh()->email);
        $this->assertNull($foreign->fresh()->website);
        $this->assertNull($social->fresh()->website);
        $this->assertNotNull($unsure->fresh()->website_searched_at);

        $ai->prompts = [];
        $this->artisan('institutions:find-websites')->assertSuccessful();
        $this->assertSame([], $ai->prompts);
    }
}
