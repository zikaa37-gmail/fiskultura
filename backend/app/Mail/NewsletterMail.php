<?php

namespace App\Mail;

use App\Models\Newsletter;
use App\Models\User;
use App\Services\Notifications\NewsletterService;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;

class NewsletterMail extends Mailable
{
    use Queueable;

    public function __construct(public Newsletter $newsletter, public ?User $user = null) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->newsletter->subject);
    }

    public function headers(): Headers
    {
        if (! $this->user) {
            return new Headers;
        }

        return new Headers(text: [
            'List-Unsubscribe' => '<'.NewsletterService::unsubscribeUrl($this->user).'>',
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ]);
    }

    public function content(): Content
    {
        $site = rtrim((string) config('app.frontend_url'), '/');

        return new Content(view: 'mail.newsletter', with: [
            'heading' => $this->newsletter->subject,
            'sections' => $this->newsletter->sections ?? [],
            'site' => $site,
            'socials' => [
                ['label' => 'Sajt fiskultura.rs', 'url' => $site],
                ['label' => 'Facebook', 'url' => config('social.links.facebook')],
                ['label' => 'Instagram', 'url' => config('social.links.instagram')],
            ],
            'unsubscribeUrl' => $this->user ? NewsletterService::unsubscribeUrl($this->user) : null,
            'profileUrl' => "{$site}/profil",
        ]);
    }
}
