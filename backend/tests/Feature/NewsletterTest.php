<?php

namespace Tests\Feature;

use App\Mail\NewsletterMail;
use App\Mail\NewsletterReminderMail;
use App\Models\Article;
use App\Models\News;
use App\Models\Newsletter;
use App\Models\Subscription;
use App\Models\User;
use App\Models\UserNotification;
use App\Services\Notifications\NewsletterService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Tests\Concerns\AuthenticatesWithJwt;
use Tests\TestCase;

class NewsletterTest extends TestCase
{
    use AuthenticatesWithJwt;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        config(['notifications.hourly_limit' => 100]);
    }

    private function user(string $email, array $overrides = []): User
    {
        $user = User::create(['name' => 'Kolega '.$email, 'email' => $email, 'password' => 'lozinka123', 'role' => User::USER]);
        $user->forceFill(['email_verified_at' => now(), ...$overrides])->save();

        return $user->fresh();
    }

    private function news(string $title, string $category, Carbon $publishedAt): News
    {
        return News::create(['slug' => str($title)->slug(), 'title' => $title, 'summary' => "Sažetak: {$title}", 'category' => $category, 'status' => News::PUBLISHED, 'published_at' => $publishedAt]);
    }

    public function test_issue_on_the_15th_goes_to_everyone_except_unsubscribed(): void
    {
        $now = Carbon::parse('2026-12-15 09:00');
        $this->travelTo($now);
        $this->news('Seminar o odbojci', 'seminar', $now->copy()->subDays(3));
        $this->news('Novi pravilnik o ocenjivanju', 'propis', $now->copy()->subDays(5));
        $this->news('Stara vest', 'vest', $now->copy()->subDays(40));
        $active = $this->user('ana@example.com');
        $this->user('odjavljen@example.com', ['newsletter' => false, 'newsletter_unsubscribed_at' => now()]);
        $this->user('neproveren@example.com', ['email_verified_at' => null]);
        $this->user('otkazao@example.com');
        Subscription::updateOrCreate(['email' => 'otkazao@example.com'], ['frequency' => 'weekly', 'channel' => 'mail'])->forceFill(['unsubscribed_at' => now()->subMonth()])->save();

        $this->artisan('newsletter:send')->assertSuccessful();

        $newsletter = Newsletter::sole();
        $this->assertSame('2026-12-15', $newsletter->period_key);
        $this->assertSame(Newsletter::SENT, $newsletter->status);
        $this->assertSame(1, $newsletter->recipients_count);
        $this->assertSame(['Seminari, takmičenja i konkursi', 'Vesti iz struke i prosvete'], array_column($newsletter->sections, 'title'));
        $this->assertSame('Novi pravilnik o ocenjivanju', $newsletter->sections[1]['items'][0]['title']);
        $this->assertStringStartsWith('Fiskultura, prva polovina decembra: Seminar o odbojci', $newsletter->subject);
        Mail::assertSent(NewsletterMail::class, 1);
        Mail::assertSent(NewsletterMail::class, fn (NewsletterMail $mail) => $mail->hasTo('ana@example.com') && str_contains($mail->render(), 'Ne želim više ove mejlove'));
        $this->assertTrue(UserNotification::where('user_id', $active->id)->where('kind', 'newsletter')->exists());

        $this->artisan('newsletter:send')->assertSuccessful();
        $this->assertSame(1, Newsletter::count());
        Mail::assertSent(NewsletterMail::class, 1);
    }

    public function test_issue_without_content_is_skipped_and_sending_respects_hourly_limit(): void
    {
        $this->travelTo(Carbon::parse('2027-01-01 09:00'));
        $this->user('ana@example.com');
        $this->artisan('newsletter:send')->assertSuccessful();
        $this->assertSame(Newsletter::SKIPPED, Newsletter::sole()->status);
        Mail::assertNothingSent();

        $this->travelTo(Carbon::parse('2027-01-15 09:00'));
        config(['notifications.hourly_limit' => 22]);
        $author = $this->user('autor@example.com', ['newsletter' => false]);
        Article::create(['author_id' => $author->id, 'slug' => 'moj-posao', 'kind' => Article::COLUMN, 'title' => 'Moj posao u vojsci', 'summary' => 'Kako izgleda dan.', 'body' => 'Tekst.', 'status' => Article::PUBLISHED, 'published_at' => now()->subDay()]);
        foreach (range(1, 4) as $index) {
            $this->user("kolega{$index}@example.com");
        }

        $this->artisan('newsletter:send')->assertSuccessful();
        $issue = Newsletter::where('period_key', '2027-01-15')->sole();
        $this->assertSame('Priče kolega', $issue->sections[0]['title']);
        $this->assertSame('Kolumna · Kolega autor@example.com', $issue->sections[0]['items'][0]['meta']);
        $this->assertSame(Newsletter::SENDING, $issue->status);
        Mail::assertSent(NewsletterMail::class, 2);

        $this->travel(61)->minutes();
        $this->artisan('newsletter:send')->assertSuccessful();
        $this->travel(61)->minutes();
        $this->artisan('newsletter:send')->assertSuccessful();
        Mail::assertSent(NewsletterMail::class, 5);
        $this->assertSame(Newsletter::SENT, $issue->fresh()->status);
        $this->assertSame(5, $issue->fresh()->sent_count);
    }

    public function test_unsubscribe_link_reminder_after_six_months_and_resubscribe(): void
    {
        $user = $this->user('ana@example.com');

        $this->get("/api/newsletter/unsubscribe/{$user->id}")->assertForbidden();
        $this->get(NewsletterService::unsubscribeUrl($user))->assertRedirect(config('app.frontend_url').'/newsletter?stanje=odjava');
        $this->assertFalse($user->fresh()->newsletter);

        $this->travel(5)->months();
        $this->artisan('newsletter:send')->assertSuccessful();
        Mail::assertNotSent(NewsletterReminderMail::class);

        $this->travel(2)->months();
        $this->artisan('newsletter:send')->assertSuccessful();
        $this->artisan('newsletter:send')->assertSuccessful();
        Mail::assertSent(NewsletterReminderMail::class, 1);
        $this->assertFalse($user->fresh()->newsletter);

        $this->get(NewsletterService::resubscribeUrl($user))->assertRedirect(config('app.frontend_url').'/newsletter?stanje=prijava');
        $this->assertTrue($user->fresh()->newsletter);
        $this->assertNull($user->fresh()->newsletter_unsubscribed_at);
    }

    public function test_profile_switch_turns_newsletter_off_and_on(): void
    {
        $user = $this->user('ana@example.com');

        $this->withJwt($user)->getJson('/api/auth/me')->assertJsonPath('newsletter', true);
        $this->withJwt($user)->patchJson('/api/auth/me', ['phone' => '060 1234567', 'name' => 'Ana', 'newsletter' => false])->assertOk()->assertJsonPath('newsletter', false);
        $this->assertNotNull($user->fresh()->newsletter_unsubscribed_at);
        $this->withJwt($user)->patchJson('/api/auth/me', ['phone' => '060 1234567', 'name' => 'Ana', 'newsletter' => true])->assertOk()->assertJsonPath('newsletter', true);
        $this->assertNull($user->fresh()->newsletter_unsubscribed_at);
    }

    public function test_mail_window_switches_newsletter_and_service_info(): void
    {
        $user = $this->user('ana@example.com');
        Subscription::where('email', 'ana@example.com')->update(['unsubscribed_at' => now()]);

        $this->withJwt($user)->patchJson('/api/auth/me/mail', ['newsletter' => false, 'service_info' => false])
            ->assertOk()
            ->assertJsonPath('newsletter', false)
            ->assertJsonPath('service_info', false);
        $this->assertNotNull($user->fresh()->newsletter_unsubscribed_at);

        $this->withJwt($user)->patchJson('/api/auth/me/mail', ['newsletter' => true])->assertOk()->assertJsonPath('newsletter', true)->assertJsonPath('service_info', false);
        $this->assertNull($user->fresh()->newsletter_unsubscribed_at);
        $this->assertSame(0, Subscription::whereNotNull('unsubscribed_at')->count());
    }

    public function test_preview_goes_only_to_given_address(): void
    {
        $this->news('Seminar o odbojci', 'seminar', now()->subDay());
        $this->user('ana@example.com');

        $this->artisan('newsletter:send', ['--to' => 'urednik@example.com'])->assertSuccessful();

        Mail::assertSent(NewsletterMail::class, fn (NewsletterMail $mail) => $mail->hasTo('urednik@example.com'));
        Mail::assertSent(NewsletterMail::class, 1);
        $this->assertSame(0, Newsletter::count());
    }
}
