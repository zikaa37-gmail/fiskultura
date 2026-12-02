<?php

namespace Tests\Feature;

use App\Mail\ContactMessageMail;
use App\Mail\PasswordResetMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class DuplicateMailTest extends TestCase
{
    use RefreshDatabase;

    private function sent(): int
    {
        return app('mailer')->getSymfonyTransport()->messages()->count();
    }

    private function contact(string $message): ContactMessageMail
    {
        return new ContactMessageMail(['email' => 'ana@example.com', 'name' => 'Ana', 'topic' => 'drugo', 'message' => $message]);
    }

    public function test_same_mail_to_same_person_goes_only_once(): void
    {
        Mail::to('urednik@example.com')->send($this->contact('Prva poruka'));
        Mail::to('Urednik@example.com')->send($this->contact('Prva poruka'));
        Mail::to('drugi@example.com')->send($this->contact('Prva poruka'));
        Mail::to('urednik@example.com')->send($this->contact('Druga poruka'));

        $this->assertSame(3, $this->sent());
        $this->assertSame(3, DB::table('sent_mails')->count());
    }

    public function test_old_copy_does_not_block_and_password_reset_can_repeat(): void
    {
        Mail::to('urednik@example.com')->send($this->contact('Poruka'));
        DB::table('sent_mails')->update(['created_at' => now()->subDays(31)]);
        Mail::to('urednik@example.com')->send($this->contact('Poruka'));

        $user = User::create(['name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'lozinka123', 'role' => User::USER]);
        Mail::to($user->email)->send(new PasswordResetMail($user, 'https://fiskultura.test/nova-lozinka?token=1'));
        Mail::to($user->email)->send(new PasswordResetMail($user, 'https://fiskultura.test/nova-lozinka?token=1'));

        $this->assertSame(4, $this->sent());
    }
}
