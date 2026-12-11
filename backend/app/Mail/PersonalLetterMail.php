<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class PersonalLetterMail extends Mailable
{
    use Queueable;

    public const DEFAULT_TOPIC = 'svom radu u školi';

    public function __construct(public User $user, public User $sender, public ?string $customSubject = null, public ?string $customBody = null) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            from: new Address((string) config('mail.from.address'), "{$this->sender->name} (fiskultura.rs)"),
            replyTo: [new Address($this->sender->email, $this->sender->name)],
            subject: $this->subjectLine(),
        );
    }

    public const PROFILE_TOKEN = '{profil}';

    public const SOCIAL_TOKEN = '{mreže}';

    public function content(): Content
    {
        return new Content(html: 'mail.personal-letter-html', text: 'mail.personal-letter', with: ['html' => $this->htmlBody(), 'body' => $this->textBody(), 'fontUrl' => $this->frontendUrl().'/fonts/inter']);
    }

    public function subjectLine(): string
    {
        if ($this->customSubject !== null) {
            return $this->customSubject;
        }

        return 'Kolega, pozdrav sa portala fiskultura.rs i tri kratka pitanja';
    }

    public function body(): string
    {
        if ($this->customBody !== null) {
            return $this->customBody;
        }

        $missing = array_values(array_filter([
            $this->user->photo ? null : '- postavi profilnu fotografiju, da kolege vide s kim pričaju',
            $this->user->phone ? null : '- upiši broj telefona, da možemo da te pozovemo kad se nešto organizuje',
        ]));
        $profile = $missing ? ['', 'Da se kolege lakše prepoznaju i povežu:', ...$missing, self::PROFILE_TOKEN] : [];

        return implode("\n", [
            'Zdravo kolega,',
            '',
            "ja sam {$this->sender->name}, jedan od ljudi koji stoje iza portala fiskultura.rs. Hvala ti na registraciji! Želim da ti se javim lično, a ne preko automatske poruke.",
            '',
            'Fiskulturu pravimo sa jednom idejom: da nastavnici fizičkog vaspitanja imaju jedno mesto gde nalaze sve što im treba za posao i gde mogu da se oslone jedni na druge. Sami to ne možemo. Portal će biti dobar onoliko koliko nas se uključi, zato mi je tvoje mišljenje zaista važno.',
            '',
            'Imam tri kratka pitanja. Dovoljno je da odgovoriš na ovaj mejl, i u par reči:',
            '',
            '1. Odakle znaš za portal: od kolege, sa mreža, preko pretrage ili nekako drugačije?',
            '2. Imaš li želju da se uključiš? Na primer da napišeš tekst o '.self::DEFAULT_TOPIC.', da pišeš povremeno, da pomogneš oko podataka za svoj kraj ili nešto treće što ti leži. Svaki doprinos, i mali, mnogo znači.',
            '3. Kako ti se čini ono što smo do sada napravili? Šta ti fali, šta treba promeniti?',
            ...$profile,
            '',
            'Zaprati nas na mrežama, tako ćeš videti novosti, a mi ćemo lakše stići i do drugih kolega:',
            self::SOCIAL_TOKEN,
            '',
            'Radujem se tvom odgovoru.',
            '',
            'Srdačno,',
            $this->sender->name,
            'fiskultura.rs',
        ]);
    }

    public function textBody(): string
    {
        return strtr($this->body(), [
            self::PROFILE_TOKEN => 'Tvoj profil: '.$this->profileUrl(),
            self::SOCIAL_TOKEN => collect($this->socials())->map(fn (array $social) => "{$social['label']}: {$social['url']}")->implode("\n"),
        ]);
    }

    public function htmlBody(): string
    {
        $link = 'color:#1a2d66;font-weight:600;';
        $profile = '<a href="'.e($this->profileUrl()).'" style="'.$link.'">Otvori svoj profil na fiskultura.rs</a>';
        $socials = collect($this->socials())
            ->map(fn (array $social) => '<a href="'.e($social['url']).'" style="display:inline-block;margin:6px 8px 0 0;text-decoration:none;" title="'.e($social['label']).'"><img src="{icon:'.$social['icon'].'}" width="32" height="32" alt="'.e($social['label']).'" style="display:block;border:0;"></a>')
            ->implode('');

        return collect(preg_split('/\n\s*\n/', str_replace("\r\n", "\n", trim($this->body()))))
            ->map(fn (string $paragraph) => '<p style="margin:0 0 14px;">'.strtr(nl2br(e($paragraph), false), [
                self::PROFILE_TOKEN => $profile,
                self::SOCIAL_TOKEN => $socials,
            ]).'</p>')
            ->implode("\n");
    }

    private function profileUrl(): string
    {
        return $this->frontendUrl().'/profil';
    }

    private function socials(): array
    {
        return [
            ['label' => 'Instagram', 'url' => (string) config('social.links.instagram'), 'icon' => 'instagram'],
            ['label' => 'Facebook', 'url' => (string) config('social.links.facebook'), 'icon' => 'facebook'],
        ];
    }

    private function frontendUrl(): string
    {
        return rtrim((string) config('app.frontend_url'), '/');
    }
}
