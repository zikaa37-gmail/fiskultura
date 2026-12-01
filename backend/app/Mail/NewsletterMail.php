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
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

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
        $sections = $this->newsletter->sections ?? [];
        $start = $this->newsletter->period_key ? Carbon::parse($this->newsletter->period_key) : NewsletterService::issueStart(now());
        $name = $this->user ? Str::before(trim($this->user->name), ' ') : '';

        return new Content(view: 'mail.newsletter', with: [
            'heading' => $this->newsletter->subject,
            'number' => $this->newsletter->exists
                ? Newsletter::where('status', '!=', Newsletter::SKIPPED)->where('id', '<=', $this->newsletter->id)->count()
                : Newsletter::where('status', Newsletter::SENT)->count() + 1,
            'period' => NewsletterService::periodLabel($start),
            'greeting' => $name !== '' ? "Zdravo {$name}," : 'Zdravo,',
            'intro' => NewsletterService::intro($sections),
            'sections' => $sections,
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
