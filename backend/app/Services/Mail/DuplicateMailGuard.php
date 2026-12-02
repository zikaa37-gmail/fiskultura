<?php

namespace App\Services\Mail;

use App\Mail\AccountVerificationMail;
use App\Mail\PasswordResetMail;
use App\Mail\SubscriptionMail;
use App\Mail\UserInvitationMail;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Mail\Events\MessageSent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;

class DuplicateMailGuard
{
    public const WINDOW_DAYS = 30;

    private const REPEATABLE = [AccountVerificationMail::class, PasswordResetMail::class, SubscriptionMail::class, UserInvitationMail::class];

    public function sending(MessageSending $event): bool
    {
        if (! $this->guarded($event->data) || ! $event->message instanceof Email) {
            return true;
        }
        $fingerprint = self::fingerprint($event->message);
        $duplicate = DB::table('sent_mails')
            ->where('fingerprint', $fingerprint)
            ->where('created_at', '>', now()->subDays(self::WINDOW_DAYS))
            ->exists();
        if ($duplicate) {
            Log::info('Isti mejl je već poslat, preskačem.', ['to' => self::recipients($event->message), 'subject' => $event->message->getSubject()]);

            return false;
        }

        return true;
    }

    public function sent(MessageSent $event): void
    {
        $message = $event->message;
        if (! $this->guarded($event->data) || ! $message instanceof Email) {
            return;
        }
        DB::table('sent_mails')->insert([
            'fingerprint' => self::fingerprint($message),
            'recipient' => mb_substr(self::recipients($message), 0, 190),
            'subject' => mb_substr((string) $message->getSubject(), 0, 255),
            'mailable' => isset($event->data['__laravel_mailable']) ? mb_substr(class_basename($event->data['__laravel_mailable']), 0, 120) : null,
            'created_at' => now(),
        ]);
    }

    public static function fingerprint(Email $message): string
    {
        $body = (string) ($message->getTextBody() ?? '');
        if ($body === '') {
            $body = strip_tags((string) ($message->getHtmlBody() ?? ''));
        }
        $body = html_entity_decode($body, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $body = preg_replace('~https?://\S+~u', '', $body);
        $body = mb_strtolower(trim(preg_replace('~\s+~u', ' ', $body)));

        return sha1(self::recipients($message).'|'.mb_strtolower((string) $message->getSubject()).'|'.$body);
    }

    private static function recipients(Email $message): string
    {
        $addresses = array_map(fn (Address $address) => mb_strtolower($address->getAddress()), $message->getTo());
        sort($addresses);

        return implode(',', $addresses);
    }

    private function guarded(array $data): bool
    {
        return ! in_array($data['__laravel_mailable'] ?? null, self::REPEATABLE, true);
    }
}
