<?php

namespace Tests\Feature;

use App\Mail\PersonalLetterMail;
use App\Models\User;
use App\Models\UserNotification;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\AuthenticatesWithJwt;
use Tests\TestCase;

class PersonalLetterTest extends TestCase
{
    use AuthenticatesWithJwt;
    use RefreshDatabase;

    private User $admin;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(UserSeeder::class);
        $this->admin = User::where('email', 'admin@fiskultura.test')->firstOrFail();
        $this->user = User::where('email', 'korisnik@fiskultura.test')->firstOrFail();
    }

    public function test_draft_greets_colleague_and_reminds_only_what_is_missing(): void
    {
        $this->user->forceFill(['photo' => null, 'phone' => '+381 64 1234567'])->save();

        $draft = $this->withJwt($this->admin)->getJson("/api/admin/users/{$this->user->id}/letter")
            ->assertOk()
            ->assertJsonPath('reply_to', $this->admin->email)
            ->assertJsonPath('sent_at', null)
            ->json();

        $this->assertStringStartsWith("Zdravo kolega,\n", $draft['body']);
        $this->assertStringContainsString($this->admin->name, $draft['body']);
        $this->assertStringContainsString('profilnu fotografiju', $draft['body']);
        $this->assertStringNotContainsString('broj telefona', $draft['body']);
        $this->assertSame(1, substr_count($draft['body'], PersonalLetterMail::PROFILE_TOKEN));
        $this->assertStringContainsString(PersonalLetterMail::SOCIAL_TOKEN, $draft['body']);
        $this->assertStringNotContainsString('http', $draft['body']);
        $this->assertStringNotContainsString('/la', $draft['body']);
        $this->assertStringNotContainsString('Hvala ti što si deo', $draft['body']);

        $mail = new PersonalLetterMail($this->user, $this->admin);
        $this->assertStringContainsString('>Otvori svoj profil na fiskultura.rs</a>', $mail->htmlBody());
        $this->assertStringContainsString('{icon:instagram}', $mail->htmlBody());
        $this->assertStringContainsString('href="'.config('social.links.facebook').'"', $mail->htmlBody());
        $this->assertStringNotContainsString('{profil}', $mail->htmlBody());
        $this->assertStringNotContainsString('{mreže}', $mail->htmlBody());
        $rendered = $mail->render();
        $this->assertStringContainsString('src="data:image/png;base64,', $rendered);
        $this->assertStringNotContainsString('{icon:', $rendered);
        $this->assertStringContainsString('Instagram: '.config('social.links.instagram'), $mail->textBody());

        $this->user->forceFill(['photo' => '12-abcdefghijklmnop.jpg'])->save();
        $this->assertStringNotContainsString(PersonalLetterMail::PROFILE_TOKEN, (new PersonalLetterMail($this->user->fresh(), $this->admin))->body());
    }

    public function test_admin_sends_edited_letter_once_with_reply_to_sender(): void
    {
        Mail::fake();
        $body = "Zdravo kolega,\r\n\r\nposebno za tebe: tekst o radu u privatnoj osnovnoj školi.";

        $this->withJwt($this->admin)->postJson("/api/admin/users/{$this->user->id}/letter", ['subject' => 'Pozdrav od Igora', 'body' => $body])
            ->assertOk()
            ->assertJsonPath('id', $this->user->id)
            ->assertJsonPath('letter_sent_at', fn ($value) => is_string($value));

        Mail::assertSent(PersonalLetterMail::class, fn (PersonalLetterMail $mail) => $mail->hasTo($this->user->email)
            && $mail->hasReplyTo($this->admin->email)
            && $mail->hasFrom(config('mail.from.address'))
            && $mail->hasSubject('Pozdrav od Igora')
            && $mail->body() === "Zdravo kolega,\n\nposebno za tebe: tekst o radu u privatnoj osnovnoj školi.");
        $this->assertDatabaseHas('personal_letters', ['user_id' => $this->user->id, 'sent_by' => $this->admin->id, 'subject' => 'Pozdrav od Igora']);
        $this->assertTrue(UserNotification::where('user_id', $this->user->id)->where('kind', 'personal_letter')->exists());

        $row = collect($this->withJwt($this->admin)->postJson('/api/admin/users/list', [])->json('data'))->firstWhere('id', $this->user->id);
        $this->assertNotNull($row['letter_sent_at']);

        $this->withJwt($this->admin)->postJson("/api/admin/users/{$this->user->id}/letter", ['subject' => 'Opet', 'body' => 'Opet'])->assertStatus(422);
        Mail::assertSentCount(1);
    }

    public function test_only_admin_sends_letters_and_not_to_self(): void
    {
        Mail::fake();
        $editor = User::where('email', 'urednik@fiskultura.test')->firstOrFail();
        $letter = ['subject' => 'Pozdrav', 'body' => 'Zdravo kolega'];

        $this->withJwt($editor)->postJson("/api/admin/users/{$this->user->id}/letter", $letter)->assertForbidden();
        $this->withJwt($editor)->getJson("/api/admin/users/{$this->user->id}/letter")->assertForbidden();
        $this->withJwt($this->admin)->postJson("/api/admin/users/{$this->admin->id}/letter", $letter)->assertStatus(422);
        $this->withJwt($this->admin)->postJson("/api/admin/users/{$this->user->id}/letter", ['subject' => '', 'body' => ''])->assertStatus(422);
        Mail::assertNothingSent();
    }
}
