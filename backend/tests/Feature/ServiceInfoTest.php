<?php

namespace Tests\Feature;

use App\Mail\ServiceInfoMail;
use App\Models\Institution;
use App\Models\News;
use App\Models\ServiceDelivery;
use App\Models\User;
use App\Services\MpnSchoolImporter;
use App\Services\Notifications\ServiceInfoService;
use App\Services\SchoolEmailFinder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\AuthenticatesWithJwt;
use Tests\TestCase;

class ServiceInfoTest extends TestCase
{
    use AuthenticatesWithJwt;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        config(['notifications.school_mailing' => true, 'notifications.hourly_limit' => 100]);
    }

    private function school(string $name, string $type, string $district, ?string $email, array $overrides = []): Institution
    {
        return Institution::create(['type' => $type, 'name' => $name, 'place' => 'Mesto', 'district' => $district, 'email' => $email, ...$overrides]);
    }

    private function user(string $email, array $schools = [], ?string $district = null, bool $serviceInfo = true): User
    {
        $user = User::create(['name' => 'Kolega', 'email' => $email, 'password' => 'lozinka123', 'role' => User::USER, 'district' => $district]);
        $user->forceFill(['email_verified_at' => now(), 'service_info' => $serviceInfo, 'schools' => array_map(fn (Institution $school) => ['institution_id' => $school->id, 'name' => $school->name, 'share' => 100], $schools)])->save();

        return $user;
    }

    private function competition(array $overrides = []): News
    {
        return News::create([
            'slug' => 'odbojka-devojcice',
            'title' => 'Okružno takmičenje u odbojci za devojčice',
            'summary' => 'Takmičenje je 12. decembra u Kraljevu, prijave do 5. decembra.',
            'body' => "Pravo učešća imaju ekipe osnovnih škola.\n\nPrijave šalju nastavnici fizičkog.",
            'category' => 'takmicenje',
            'audience_level' => 'osnovna',
            'audience_district' => 'Raški',
            'status' => News::PUBLISHED,
            'published_at' => now()->subMinute(),
            ...$overrides,
        ]);
    }

    public function test_competition_goes_only_to_matching_level_and_district(): void
    {
        $osRaski = $this->school('OŠ „Vuk Karadžić”', 'osnovna', 'Raški', 'Sekretar.OS@skola.test');
        $this->school('Gimnazija Kraljevo', 'srednja', 'Raški', 'gimnazija@skola.test');
        $this->school('OŠ „Njegoš”', 'osnovna', 'Nišavski', 'njegos@skola.test');
        $this->school('OŠ „Odjavljena”', 'osnovna', 'Raški', 'odjava@skola.test', ['mailing_unsubscribed_at' => now()]);
        $this->school('OŠ „Bez mejla”', 'osnovna', 'Raški', null);
        $ssRaski = Institution::where('name', 'Gimnazija Kraljevo')->first();
        $this->user('ana@example.com', [$osRaski], 'Raški');
        $this->user('srednja@example.com', [$ssRaski], 'Raški');
        $this->user('nis@example.com', [], 'Nišavski');
        $this->user('iskljucen@example.com', [$osRaski], 'Raški', false);
        $this->user('bez-skole@example.com');
        $news = $this->competition();

        $this->artisan('service-info:send')->assertSuccessful();

        $this->assertEqualsCanonicalizing(['ana@example.com', 'bez-skole@example.com', 'sekretar.os@skola.test'], ServiceDelivery::pluck('email')->all());
        $this->assertSame(3, ServiceDelivery::where('status', ServiceDelivery::SENT)->count());
        Mail::assertSent(ServiceInfoMail::class, fn (ServiceInfoMail $mail) => $mail->hasTo('sekretar.os@skola.test')
            && str_starts_with($mail->envelope()->subject, 'Za aktiv fizičkog vaspitanja — Takmičenje:')
            && str_contains($mail->render(), 'Ne želimo ove informacije na ovu adresu'));
        Mail::assertSent(ServiceInfoMail::class, fn (ServiceInfoMail $mail) => $mail->hasTo('ana@example.com') && $mail->envelope()->subject === 'Takmičenje: Okružno takmičenje u odbojci za devojčice');
        $this->assertNotNull($news->fresh()->service_queued_at);

        $this->artisan('service-info:send')->assertSuccessful();
        Mail::assertSent(ServiceInfoMail::class, 3);
    }

    public function test_author_and_publisher_do_not_get_service_info_about_their_own_news(): void
    {
        $author = $this->user('autor@example.com');
        $publisher = $this->user('urednik@example.com');
        $this->user('kolega@example.com');
        $this->competition(['author_id' => $author->id, 'published_by' => $publisher->id]);

        $this->artisan('service-info:send')->assertSuccessful();

        $this->assertSame(['kolega@example.com'], ServiceDelivery::pluck('email')->all());
    }

    public function test_school_mailing_switch_ordinary_news_and_unknown_level(): void
    {
        $this->school('OŠ „Vuk Karadžić”', 'osnovna', 'Raški', 'os@skola.test');
        $this->user('ana@example.com');
        News::create(['slug' => 'obicna', 'title' => 'Obična vest', 'summary' => 'x', 'category' => 'vest', 'status' => News::PUBLISHED, 'published_at' => now()]);
        $this->competition(['slug' => 'bez-nivoa', 'audience_level' => null, 'audience_district' => null]);
        config(['notifications.school_mailing' => false]);
        $this->competition(['slug' => 'iskljuceno-skolama']);

        $this->artisan('service-info:send')->assertSuccessful();

        $this->assertSame(['ana@example.com'], ServiceDelivery::distinct()->pluck('email')->all());
        $this->assertSame(0, ServiceDelivery::where('kind', ServiceDelivery::SCHOOL)->count());
    }

    public function test_unsubscribe_links_and_hourly_limit(): void
    {
        $school = $this->school('OŠ „Vuk Karadžić”', 'osnovna', 'Raški', 'os@skola.test');
        $other = $this->school('OŠ „Dositej”', 'osnovna', 'Raški', 'dositej@skola.test');
        $user = $this->user('ana@example.com');
        config(['notifications.hourly_limit' => 11]);
        $this->competition();

        $this->artisan('service-info:send')->assertSuccessful();
        $this->assertSame(['ana@example.com'], ServiceDelivery::where('status', ServiceDelivery::SENT)->pluck('email')->all());

        $this->get("/api/service-info/unsubscribe/school/{$school->id}")->assertForbidden();
        $this->get(ServiceInfoService::schoolUnsubscribeUrl($school))->assertRedirect(config('app.frontend_url').'/servisne-informacije?stanje=skola-odjava');
        $this->get(ServiceInfoService::userUnsubscribeUrl($user))->assertRedirect(config('app.frontend_url').'/servisne-informacije?stanje=odjava');
        $this->assertNotNull($school->fresh()->mailing_unsubscribed_at);
        $this->assertFalse($user->fresh()->service_info);

        $this->travel(61)->minutes();
        $this->artisan('service-info:send')->assertSuccessful();
        $this->assertSame(ServiceDelivery::SKIPPED, ServiceDelivery::where('email', 'os@skola.test')->value('status'));
        $this->assertSame(ServiceDelivery::SENT, ServiceDelivery::where('email', 'dositej@skola.test')->value('status'));
        $this->assertSame($other->id, ServiceDelivery::where('email', 'dositej@skola.test')->value('institution_id'));
    }

    public function test_colleague_with_school_in_profile_sets_school_email(): void
    {
        $school = $this->school('OŠ „Vuk Karadžić”', 'osnovna', 'Raški', null);
        $own = $this->user('ana@example.com', [$school]);
        $stranger = $this->user('marko@example.com');

        $this->withJwt($stranger)->patchJson("/api/institutions/{$school->id}/email", ['email' => 'os@skola.test'])->assertForbidden();
        $this->withJwt($own)->patchJson("/api/institutions/{$school->id}/email", ['email' => 'nije-mejl'])->assertUnprocessable();
        $this->withJwt($own)->patchJson("/api/institutions/{$school->id}/email", ['email' => 'Sekretarijat@OS.skola.test'])
            ->assertOk()
            ->assertJsonPath('email', 'sekretarijat@os.skola.test')
            ->assertJsonPath('email_source', 'kolega');
        $this->assertSame(['service_info' => true], ['service_info' => $this->withJwt($own)->getJson('/api/auth/me')->json('service_info')]);
        $this->withJwt($own)->patchJson('/api/auth/me', ['phone' => '060 1234567', 'name' => 'Ana', 'service_info' => false])->assertOk()->assertJsonPath('service_info', false);
    }

    public function test_finder_prefers_secretary_and_mpn_rows_take_email_and_website(): void
    {
        Http::fake([
            'os-vuk.test/robots.txt' => Http::response("User-agent: *\nDisallow: /admin\n"),
            'os-vuk.test/kontakt' => Http::response('<p>Direktor: direktor@os-vuk.test</p><p>Sekretar škole: <a href="mailto:sekretar@os-vuk.test">pišite nam</a></p><p>Računovodstvo: racunovodstvo@os-vuk.test</p>'),
            'os-vuk.test*' => Http::response('<html><body><a href="/kontakt">Kontakt</a><img src="logo@2x.png"> info [at] os-vuk.test</body></html>'),
        ]);
        $school = $this->school('OŠ „Vuk Karadžić”', 'osnovna', 'Raški', null, ['website' => 'os-vuk.test']);

        $this->assertSame('sekretar@os-vuk.test', app(SchoolEmailFinder::class)->find($school));

        $this->artisan('institutions:find-emails')->assertSuccessful();
        $this->assertSame('sekretar@os-vuk.test', $school->fresh()->email);
        $this->assertSame('sajt', $school->fresh()->email_source);

        $rows = app(MpnSchoolImporter::class)->rows([['nazivUstanove' => 'ОШ Пример', 'mesto' => 'Краљево', 'opstina' => 'Краљево', 'okrug' => 'Рашки', 'maticniBroj' => '123', 'eMail' => 'os.primer@gmail.com; direktor@os.rs', 'webAdresa' => 'www.osprimer.edu.rs']], []);
        $this->assertSame('os.primer@gmail.com', $rows[0]['email']);
        $this->assertSame('http://www.osprimer.edu.rs', $rows[0]['website']);
    }
}
