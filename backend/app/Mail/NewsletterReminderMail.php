<?php

namespace App\Mail;

use App\Models\User;
use App\Services\Notifications\NewsletterService;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class NewsletterReminderMail extends Mailable
{
    use Queueable;

    public function __construct(public User $user) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Da li želite ponovo pregled novosti sa Fiskulture?');
    }

    public function content(): Content
    {
        return new Content(view: 'mail.action', with: [
            'heading' => 'Pregled novosti sa Fiskulture',
            'greeting' => "Zdravo {$this->user->name},",
            'lines' => [
                'Pre nekoliko meseci ste se odjavili od pregleda novosti koji šaljemo dva puta mesečno: seminari, takmičenja, vesti iz prosvete i tekstovi kolega, sve na jednom mestu.',
                'Ako želite ponovo da ga primate, kliknite na dugme. Ako ne, ništa ne morate da radite: nećemo vam slati pregled, a sledeće pitanje stiže tek za šest meseci.',
            ],
            'actionLabel' => 'Da, želim pregled novosti',
            'actionUrl' => NewsletterService::resubscribeUrl($this->user),
            'footnote' => 'Ovo podešavanje možete promeniti i u svom profilu na fiskultura.rs.',
        ]);
    }
}
