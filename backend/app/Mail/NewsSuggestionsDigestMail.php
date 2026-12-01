<?php

namespace App\Mail;

use App\Models\NewsSuggestion;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class NewsSuggestionsDigestMail extends Mailable
{
    use Queueable;

    public function __construct(public Collection $suggestions) {}

    public function envelope(): Envelope
    {
        $count = $this->suggestions->count();

        return new Envelope(subject: $count === 1
            ? 'Predlog vesti: '.Str::limit($this->title($this->suggestions->first()), 80)
            : "Novi predlozi vesti ({$count})");
    }

    public function content(): Content
    {
        $lines = $this->suggestions->take(15)->map(function (NewsSuggestion $suggestion) {
            $organization = $suggestion->organization?->short_name ?: ($suggestion->organization?->name ?? $suggestion->sender_organization);
            $summary = $suggestion->draft['summary'] ?? $suggestion->excerpt;

            return trim(($organization ? "{$organization}: " : '').'„'.$this->title($suggestion).'”'.($summary ? ' — '.Str::limit($summary, 220) : ''));
        })->values()->all();

        if ($this->suggestions->count() > 15) {
            $lines[] = 'I još '.($this->suggestions->count() - 15).' na stranici predloga.';
        }

        return new Content(view: 'mail.action', with: [
            'heading' => 'Novi predlozi vesti',
            'greeting' => 'Uredništvu,',
            'lines' => [
                'Stigle su nove objave organizacija. Za svaku je spreman nacrt vesti: pregledajte ga, po potrebi izmenite i objavite.',
                ...$lines,
            ],
            'actionLabel' => 'Otvori predloge',
            'actionUrl' => rtrim((string) config('app.frontend_url'), '/').'/admin/predlozi',
            'footnote' => 'Vest se piše svojim rečima, uz link na izvor. Ovo obaveštenje stiže kad se pojave novi predlozi.',
        ]);
    }

    private function title(NewsSuggestion $suggestion): string
    {
        return ($suggestion->draft['title'] ?? null) ?: $suggestion->title;
    }
}
