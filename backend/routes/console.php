<?php

use App\Http\Controllers\Api\Admin\AdminNewsController;
use App\Mail\NewsletterMail;
use App\Mail\RegulationChangesMail;
use App\Models\Institution;
use App\Models\News;
use App\Models\Newsletter;
use App\Models\Organization;
use App\Models\OrganizationSource;
use App\Models\Regulation;
use App\Models\Topic;
use App\Models\User;
use App\Services\Ai\DebateIntroWriter;
use App\Services\Ai\NewsDrafter;
use App\Services\Inbox;
use App\Services\Instagram\InstagramAccount;
use App\Services\Instagram\InstagramPublisher;
use App\Services\LinkChecker;
use App\Services\Mail\DuplicateMailGuard;
use App\Services\Mailbox\Mailbox;
use App\Services\Mailbox\MailboxUnavailableException;
use App\Services\Notifications\DebatePromoter;
use App\Services\Notifications\NewsletterService;
use App\Services\Notifications\NewsNotifier;
use App\Services\Notifications\ServiceInfoService;
use App\Services\PisChecker;
use App\Services\SchoolEmailFinder;
use App\Services\SourceChecker;
use App\Services\SuggestionNotifier;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Str;

Artisan::command('app:admin {email} {--password=} {--name=Administrator}', function (string $email) {
    $password = (string) $this->option('password');

    if (strlen($password) < 8) {
        $this->error('Lozinka admina mora imati bar 8 znakova.');

        return 1;
    }

    $user = User::firstOrNew(['email' => Str::lower($email)]);
    $user->fill(['name' => $user->name ?? $this->option('name'), 'role' => User::ADMIN, 'password' => $password]);
    $user->forceFill(['email_verified_at' => $user->email_verified_at ?? now(), 'blocked_at' => null])->save();

    $this->info("Admin {$user->email} je spreman.");

    return 0;
})->purpose('Pravi ili ažurira administratorski nalog');

Artisan::command('app:user {email} {role} {--password=} {--name=}', function (string $email, string $role) {
    $password = (string) $this->option('password');

    if (! in_array($role, User::ROLES, true)) {
        $this->error('Uloga mora biti jedna od: '.implode(', ', User::ROLES).'.');

        return 1;
    }
    if (strlen($password) < 8) {
        $this->error('Lozinka mora imati bar 8 znakova.');

        return 1;
    }

    $user = User::firstOrNew(['email' => Str::lower($email)]);
    $user->fill(['name' => $this->option('name') ?: ($user->name ?? Str::before($email, '@')), 'role' => $role, 'password' => $password]);
    $user->forceFill(['email_verified_at' => $user->email_verified_at ?? now(), 'blocked_at' => null])->save();

    $this->info("Nalog {$user->email} ({$role}) je spreman.");

    return 0;
})->purpose('Pravi ili ažurira nalog sa zadatom ulogom i lozinkom (nalozi za testiranje)');

Artisan::command('organizations:check-links {--slug=}', function (LinkChecker $checker) {
    $counts = [LinkChecker::OK => 0, LinkChecker::BROKEN => 0, LinkChecker::UNKNOWN => 0];

    Organization::query()
        ->when($this->option('slug'), fn ($query, string $slug) => $query->where('slug', $slug))
        ->orderBy('id')
        ->each(function (Organization $organization) use ($checker, &$counts) {
            foreach ($checker->checkOrganization($organization) as $field => $check) {
                $counts[$check['status']]++;
                if ($check['status'] === LinkChecker::BROKEN) {
                    $this->warn("{$organization->slug} {$field}: ne radi ({$check['code']}) {$check['url']}");
                }
            }
        });

    $this->info("Linkovi: {$counts['ok']} rade, {$counts['broken']} ne rade, {$counts['unknown']} nije moguće proveriti.");

    return 0;
})->purpose('Proverava sajtove i mreže organizacija i pamti koji ne rade');

Schedule::command('organizations:check-links')->weeklyOn(1, '04:00');

Artisan::command('sources:check {--organization=}', function (SourceChecker $checker, NewsDrafter $drafter, SuggestionNotifier $notifier) {
    $organizations = Organization::query()->when($this->option('organization'), fn ($query, string $slug) => $query->where('slug', $slug))->get();
    $added = $organizations->sum(fn (Organization $organization) => OrganizationSource::syncFor($organization));
    $counts = [SourceChecker::OK => 0, SourceChecker::NO_FEED => 0, SourceChecker::BLOCKED => 0, SourceChecker::ERROR => 0];
    $found = 0;

    OrganizationSource::query()
        ->with('organization')
        ->where('mode', OrganizationSource::AUTO)
        ->whereIn('organization_id', $organizations->where('news_sources', true)->pluck('id'))
        ->orderBy('id')
        ->each(function (OrganizationSource $source) use ($checker, &$counts, &$found) {
            $result = $checker->check($source);
            $counts[$result['status']]++;
            $found += $result['found'];
            if ($result['status'] === SourceChecker::ERROR) {
                $this->warn("{$source->organization->slug} {$source->url}: {$source->last_error}");
            }
        });

    $this->info("Izvori: novih {$added}, sa fidom {$counts['ok']}, bez fida {$counts['no_feed']}, zabranjeno u robots.txt {$counts['blocked']}, greška {$counts['error']}. Novih predloga vesti: {$found}.");

    if ($found > 0) {
        $drafted = $drafter->runPending(30);
        $sent = $notifier->notify();
        $this->info("Nacrta vesti: {$drafted}. Predloga u obaveštenju: {$sent}.");
    }

    return 0;
})->purpose('Čita RSS i javne fidove organizacija, nove objave stavlja u red predloga, pravi nacrte vesti i javlja uredništvu');

Schedule::command('sources:check')->dailyAt('06:15')->withoutOverlapping(60);

Artisan::command('suggestions:draft {--limit=20}', function (NewsDrafter $drafter, SuggestionNotifier $notifier) {
    $drafted = $drafter->runPending((int) $this->option('limit'));
    $sent = $notifier->notify();
    $this->info("Nacrta vesti: {$drafted}. Predloga u obaveštenju: {$sent}.");

    return 0;
})->purpose('Pravi nacrte vesti za predloge koji čekaju (AI) i javlja uredništvu za nove predloge');

Schedule::command('suggestions:draft')->hourlyAt(40)->withoutOverlapping(30);

Artisan::command('news:fill-drafts {--limit=10}', function (NewsDrafter $drafter) {
    $done = 0;
    AdminNewsController::emptyDrafts()
        ->with('organization')
        ->orderBy('id')
        ->limit((int) $this->option('limit'))
        ->get()
        ->each(function (News $news) use ($drafter, &$done) {
            if ($drafter->fillNews($news)) {
                $done++;
            }
        });
    $this->info("Nacrti vesti: dopunjeno {$done}.");

    return 0;
})->purpose('Nacrtima vesti bez sažetka ili teksta AI piše ono što fali (postojeći tekst ne dira)');

Schedule::command('news:fill-drafts')->hourlyAt(50)->withoutOverlapping(30);

Artisan::command('debates:intros {--limit=2}', function (DebateIntroWriter $writer) {
    $done = $writer->runPending((int) $this->option('limit'));
    $this->info("Uvodni pregledi: obrađeno {$done}.");

    return 0;
})->purpose('Pravi uvodne preglede tema koji čekaju (AI sa pretragom interneta)');

Schedule::command('debates:intros')->everyFiveMinutes()->withoutOverlapping(20);

Artisan::command('instagram:publish-scheduled', function (InstagramPublisher $publisher) {
    $this->info('Instagram: objavljeno zakazanih '.$publisher->publishDue().'.');

    return 0;
})->purpose('Objavljuje zakazane Instagram objave kojima je došlo vreme');

Schedule::command('instagram:publish-scheduled')->everyFiveMinutes()->withoutOverlapping(15);

Artisan::command('instagram:refresh-token', function (InstagramAccount $account) {
    $this->info($account->refresh() ? 'Instagram token je osvežen.' : 'Instagram token nije osvežen (nalog nije povezan ili token više ne važi).');

    return 0;
})->purpose('Osvežava dugotrajni Instagram token (važi 60 dana)');

Schedule::command('instagram:refresh-token')->weeklyOn(1, '04:30');

Artisan::command('ai:check', function () {
    $key = (string) config('services.anthropic.key');
    if ($key === '') {
        $this->warn('AI: NEMA KLJUČA (ANTHROPIC_API_KEY nije u .env ili je config keširan bez njega).');

        return 1;
    }

    try {
        $model = (new Anthropic\Client(apiKey: $key))->models->retrieve('claude-opus-5-5');
        $this->line("AI: ključ radi ({$model->id}).");

        return 0;
    } catch (Throwable $error) {
        $this->warn('AI: ključ postoji, ali API ga odbija: '.mb_substr($error->getMessage(), 0, 200));

        return 1;
    }
})->purpose('Proverava da li server ima Anthropic ključ i da li ga API prihvata (ne troši tokene)');

Artisan::command('mailbox:check', function (Mailbox $mailbox) {
    try {
        $result = $mailbox->check();
    } catch (MailboxUnavailableException $error) {
        $this->warn($error->getMessage());

        return 0;
    }

    $this->line('Nalog: '.$mailbox->address());
    $this->line('IMAP: '.($result['imap'] ? "radi, foldera {$result['folders']}, nepročitano u INBOX {$result['inbox_unread']}, Sent: ".($result['sent_folder'] ?? 'nije pronađen') : 'NE RADI: '.($result['imap_error'] ?? '')));
    $this->line('SMTP: '.($result['smtp'] ? 'prijava radi' : 'NE RADI: '.($result['smtp_error'] ?? '')));

    return $result['imap'] && $result['smtp'] ? 0 : 1;
})->purpose('Proverava prijavu na IMAP i SMTP naloga za poštu u adminu (ništa ne šalje)');

Artisan::command('notifications:send {--dry-run}', function (NewsNotifier $notifier, DebatePromoter $promoter) {
    $dry = (bool) $this->option('dry-run');
    $debates = $promoter->run($notifier->remainingBudget(now()), $dry);

    $this->info(($dry ? 'Probno: ' : '')."Poziva na debatu: {$debates['sent']}, neuspelih: {$debates['failed']}.");
    if ($debates['limited']) {
        $this->warn('Dostignut je limit po satu; ostatak ide u sledećem pokretanju.');
    }

    return 0;
})->purpose('Šalje pozive na debatu; vesti idu samo kroz pregled novosti (newsletter:send) i servisne informacije');

Schedule::command('notifications:send')->everyTenMinutes()->withoutOverlapping();

Artisan::command('newsletter:send {--to= : pošalji pregled samo na ovu adresu, bez upisa} {--days=15 : za probu, koliko dana unazad}', function (NewsletterService $service) {
    if ($to = $this->option('to')) {
        $now = now();
        $from = $now->copy()->subDays((int) $this->option('days'));
        $sections = $service->sections($from, $now);
        $newsletter = new Newsletter(['subject' => $service->subject(NewsletterService::issueStart($now), $sections), 'sections' => $sections]);
        Mail::to($to)->send(new NewsletterMail($newsletter));
        $this->info('Probni pregled je poslat na '.$to.' (sekcija: '.count($sections).').');

        return 0;
    }

    $result = $service->run();
    $this->info('Pregled novosti: '.($result['created'] ? "novi broj {$result['created']} ({$result['status']}), " : '')."poslato {$result['sent']}, podsetnika {$result['reminded']}.");

    return 0;
})->purpose('Pravi pregled novosti 1. i 15. u mesecu, šalje ga svima sa nalogom (u okviru limita mejlova na sat) i jednom u 6 meseci pita odjavljene');

Schedule::command('newsletter:send')->everyTenMinutes()->withoutOverlapping(30);

Artisan::command('service-info:send', function (ServiceInfoService $service) {
    $result = $service->run();
    $this->info("Servisne informacije: u red {$result['queued']}, poslato {$result['sent']}.");

    return 0;
})->purpose('Čim se objavi takmičenje, seminar ili konkurs, šalje ga kolegama (prekidač u profilu) i školama tog nivoa i okruga (SCHOOL_MAILING)');

Schedule::command('service-info:send')->everyFiveMinutes()->withoutOverlapping(30);

Artisan::command('institutions:find-emails {--limit=40} {--type=}', function (SchoolEmailFinder $finder) {
    $schools = Institution::query()
        ->whereIn('type', $this->option('type') ? [$this->option('type')] : ['osnovna', 'srednja'])
        ->where(fn ($query) => $query->whereNull('email')->orWhere('email', ''))
        ->whereNotNull('website')
        ->where('website', '!=', '')
        ->where(fn ($query) => $query->whereNull('email_checked_at')->orWhere('email_checked_at', '<', now()->subDays(60)))
        ->orderBy('email_checked_at')
        ->orderBy('id')
        ->limit((int) $this->option('limit'))
        ->get();
    $found = 0;
    foreach ($schools as $school) {
        $email = $finder->find($school);
        $school->forceFill(['email_checked_at' => now(), ...($email ? ['email' => $email, 'email_source' => 'sajt'] : [])])->save();
        $found += $email ? 1 : 0;
    }
    $missing = Institution::whereIn('type', ['osnovna', 'srednja'])->where(fn ($query) => $query->whereNull('email')->orWhere('email', ''))->count();
    $this->info("Sajtovi škola: provereno {$schools->count()}, pronađen mejl {$found}. Škola bez mejla: {$missing}.");

    return 0;
})->purpose('Sa sajtova škola bez mejla čita kontakt mejl (sekretar ili opšti), uz poštovanje robots.txt');

Schedule::command('institutions:find-emails')->hourlyAt(25)->withoutOverlapping(50);

Artisan::command('institutions:find-websites {--limit=40} {--batch=8} {--type=}', function (App\Services\SchoolWebsiteFinder $finder) {
    if (! $finder->available()) {
        $this->warn('AI nije podešen (ANTHROPIC_API_KEY), sajtovi škola se ne traže.');

        return 0;
    }
    $schools = Institution::query()
        ->whereIn('type', $this->option('type') ? [$this->option('type')] : ['osnovna', 'srednja'])
        ->where(fn ($query) => $query->whereNull('email')->orWhere('email', ''))
        ->where(fn ($query) => $query->whereNull('website')->orWhere('website', ''))
        ->whereNull('mailing_unsubscribed_at')
        ->where(fn ($query) => $query->whereNull('website_searched_at')->orWhere('website_searched_at', '<', now()->subDays(90)))
        ->orderBy('website_searched_at')
        ->orderBy('id')
        ->limit((int) $this->option('limit'))
        ->get();
    $total = ['checked' => 0, 'websites' => 0, 'emails' => 0];
    foreach ($schools->chunk(max(1, (int) $this->option('batch'))) as $batch) {
        try {
            $counts = $finder->search($batch->values());
        } catch (App\Services\Ai\AiUnavailableException $error) {
            $this->warn($error->getMessage());
            break;
        }
        foreach ($counts as $key => $value) {
            $total[$key] += $value;
        }
    }
    $left = Institution::whereIn('type', ['osnovna', 'srednja'])->where(fn ($query) => $query->whereNull('email')->orWhere('email', ''))->whereNull('website_searched_at')->count();
    $this->info("Sajtovi škola (AI): provereno {$total['checked']}, pronađen sajt {$total['websites']}, mejl {$total['emails']}. Čeka pretragu: {$left}.");

    return 0;
})->purpose('AI pretragom (samo srpski izvori) nalazi zvanične sajtove škola bez mejla i sa njih čita mejl sekretarijata');

Schedule::command('institutions:find-websites')->hourlyAt(15)->withoutOverlapping(55);

Artisan::command('regulations:check {--key=} {--no-mail}', function (PisChecker $checker) {
    $counts = ['baseline' => 0, 'same' => 0, 'changed' => 0, 'skipped' => 0, 'failed' => 0];
    $lines = [];

    Regulation::query()
        ->when($this->option('key'), fn ($query, string $key) => $query->where('key', $key))
        ->orderBy('sort')
        ->each(function (Regulation $regulation) use ($checker, &$counts, &$lines) {
            try {
                $result = $checker->check($regulation);
            } catch (Throwable $error) {
                $counts['failed']++;
                $this->warn("{$regulation->key}: {$error->getMessage()}");

                return;
            }
            $counts[$result['status']]++;
            if ($result['status'] === 'changed') {
                $lines[] = "{$regulation->title}: {$result['detail']}";
                $this->warn("{$regulation->key}: {$result['detail']}");
            }
        });

    $this->info("Propisi: {$counts['changed']} sa novim izmenama, {$counts['same']} bez promene, {$counts['baseline']} prvi put zabeleženo, {$counts['skipped']} van PIS-a, {$counts['failed']} neuspelo.");

    $recipients = User::query()->whereIn('role', [User::EDITOR, User::ADMIN])->whereNull('blocked_at')->whereNotNull('email_verified_at')->pluck('email');
    if ($lines && $recipients->isNotEmpty() && ! $this->option('no-mail')) {
        Mail::to($recipients->all())->send(new RegulationChangesMail($lines));
        app(Inbox::class)->recordForEmails($recipients, 'regulation_changes', 'Nove izmene propisa u PIS-u ('.count($lines).')', implode("\n", array_slice($lines, 0, 10)), '/admin/propisi');
    }

    return 0;
})->purpose('Proverava u PIS-u da li su propisi iz kataloga dobili nove izmene i javlja urednicima');

Schedule::command('regulations:check')->weeklyOn(1, '05:00')->withoutOverlapping();

Artisan::command('institutions:import {file} {--type=} {--source=}', function (App\Services\InstitutionImporter $importer) {
    $counts = $importer->importFile($this->argument('file'), $this->option('type'), $this->option('source'));
    $this->info("Ustanove: novih {$counts['created']}, dopunjenih {$counts['updated']}, preskočenih {$counts['skipped']}.");
})->purpose('Uvoz ustanova (škole, fakulteti) iz JSON ili CSV fajla');

Artisan::command('facilities:report', function (App\Services\Facilities\FacilityReporter $reporter) {
    foreach (['osnovna', 'srednja'] as $type) {
        $scope = ['type' => $type];
        if ($reporter->stats($scope)['with_data'] === 0) {
            $this->line("Infrastruktura ({$type}): nema upisanih podataka, izveštaj se ne pravi.");

            continue;
        }
        $report = $reporter->generate($scope);
        $this->info("Infrastruktura ({$type}): izveštaj #{$report->id}".($report->error ? " bez AI teksta ({$report->error})" : '').'.');
    }
})->purpose('Mesečni AI izveštaj o infrastrukturi za FV (osnovne i srednje škole)');

Schedule::command('facilities:report')->monthlyOn(1, '05:00')->withoutOverlapping(30);

Artisan::command('institutions:import-mpn {--dir=} {--emails : samo mejlovi za škole koje ih još nemaju} {--type= : osnovna ili srednja} {--timeout= : jedan pokušaj preuzimanja sa ovoliko sekundi (za deploy)}', function (App\Services\MpnSchoolImporter $importer) {
    if ($this->option('timeout')) {
        $importer->quick((int) $this->option('timeout'));
    }
    $type = $this->option('type') ?: null;
    if ($this->option('emails')) {
        foreach ($importer->importEmails($this->option('dir'), $type) as $type => $counts) {
            $this->info("Mejlovi škola ({$type}): bez mejla {$counts['missing']}, pronađeno u podacima MPN {$counts['found']}.");
        }

        return 0;
    }
    foreach ($importer->import($this->option('dir'), $type) as $type => $counts) {
        $this->info("Škole ({$type}): novih {$counts['created']}, dopunjenih {$counts['updated']}, preskočenih {$counts['skipped']}.");
    }
})->purpose('Uvoz osnovnih i srednjih škola iz otvorenih podataka Ministarstva prosvete (opendata.mpn.gov.rs)');

Schedule::command('institutions:import-mpn')->monthlyOn(2, '04:00')->withoutOverlapping(30);

Artisan::command('topics:rename {slug} {name}', function (string $slug, string $name) {
    $topic = Topic::where('slug', $slug)->first();
    if (! $topic) {
        $this->error("Tema {$slug} ne postoji.");

        return 1;
    }
    $topic->update(['name' => $name]);
    $this->info("Tema {$slug} se sada zove „{$name}”.");
})->purpose('Preimenuje temu tekstova (slug ostaje isti)');

Artisan::command('topics:merge {from} {into}', function (string $from, string $into) {
    $source = Topic::where('slug', $from)->first();
    $target = Topic::where('slug', $into)->first();
    if (! $source || ! $target || $source->is($target)) {
        $this->error('Obe teme moraju da postoje i da budu različite.');

        return 1;
    }
    $moved = $source->articles()->update(['topic_id' => $target->id]);
    $source->delete();
    $this->info("Prebačeno tekstova: {$moved}. Tema {$from} je obrisana.");
})->purpose('Spaja dve teme tekstova: tekstovi prelaze u drugu, prva se briše');

Schedule::call(fn () => DB::table('sent_mails')->where('created_at', '<', now()->subDays(DuplicateMailGuard::WINDOW_DAYS * 2))->delete())->name('sent-mails:prune')->dailyAt('03:30');
