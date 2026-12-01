<?php

namespace App\Mail;

use App\Models\Institution;
use App\Models\News;
use App\Models\User;
use App\Services\Notifications\ServiceInfoService;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
use Illuminate\Support\Str;

class ServiceInfoMail extends Mailable
{
    use Queueable;

    private const LABELS = ['takmicenje' => 'Takmičenje', 'seminar' => 'Seminar', 'konkurs' => 'Konkurs'];

    public function __construct(public News $news, public ?Institution $institution = null, public ?User $user = null) {}

    public function envelope(): Envelope
    {
        $label = self::LABELS[$this->news->category] ?? 'Obaveštenje';

        return new Envelope(subject: $this->institution
            ? Str::limit("Za aktiv fizičkog vaspitanja — {$label}: {$this->news->title}", 180)
            : Str::limit("{$label}: {$this->news->title}", 180));
    }

    public function headers(): Headers
    {
        $url = $this->unsubscribeUrl();

        return $url ? new Headers(text: ['List-Unsubscribe' => "<{$url}>", 'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click']) : new Headers;
    }

    public function content(): Content
    {
        $site = rtrim((string) config('app.frontend_url'), '/');
        $news = $this->news;
        $level = ['osnovna' => 'Osnovne škole', 'srednja' => 'Srednje škole', 'obe' => 'Osnovne i srednje škole'][$news->audience_level] ?? null;

        return new Content(view: 'mail.service-info', with: [
            'heading' => $news->title,
            'label' => self::LABELS[$news->category] ?? 'Obaveštenje',
            'audience' => trim(implode(' · ', array_filter([$level, $news->audience_district ? ($news->audience_district === 'Grad Beograd' ? 'Grad Beograd' : "{$news->audience_district} okrug") : 'cela Srbija']))),
            'forSchool' => (bool) $this->institution,
            'schoolName' => $this->institution?->name,
            'title' => $news->title,
            'summary' => $news->summary,
            'body' => $news->body ? Str::limit($news->body, 900) : null,
            'organization' => $news->organization?->name,
            'url' => "{$site}/vesti/{$news->slug}",
            'sourceUrl' => $news->source_url,
            'site' => $site,
            'unsubscribeUrl' => $this->unsubscribeUrl(),
            'profileUrl' => "{$site}/profil",
        ]);
    }

    private function unsubscribeUrl(): ?string
    {
        return match (true) {
            (bool) $this->institution => ServiceInfoService::schoolUnsubscribeUrl($this->institution),
            (bool) $this->user => ServiceInfoService::userUnsubscribeUrl($this->user),
            default => null,
        };
    }
}
