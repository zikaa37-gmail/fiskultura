# Fiskultura

## Project

Portal za nastavnike fizičkog vaspitanja u Srbiji (`fiskultura.rs`): vesti i objave, strukovna
udruženja, sportovi i pravila sa PDF uputstvima, stručna pomoć, obaveštenja mejlom, linkovi ka
aplikacijama (e-pripreme, Evidencija FV, Jadžent, Zdravitas). Koncept: `docs/koncept.md`, zadaci:
`docs/zadaci.md`, istraživanje udruženja: `docs/izvori/udruzenja.md`; podaci za uvoz u bazu:
`backend/database/data/*.json` (`ContentSeeder` / `ContentImporter`, uvoz je idempotentan).

- Koren repoa: **statička naslovna** koja je sada na `fiskultura.rs` (`index.html`, `style.css`,
  `main.js`, `deploy/deploy.py`). Ostaje dok portal ne zameni naslovnu (zadatak #5).
- `frontend/`: Angular 22 sa SSR-om (zoneless, OnPush, signali): javne stranice se prerenderuju pri deploy-u
  (`app.routes.server.ts`), SEO svake stranice ide kroz `core/seo/seo.service.ts` (ruta `data.seo` ili detalj sam
  zove `SeoService.set`); podstranica sekcije samo za članove (`MEMBERS_ONLY`) za neprijavljene ima SEO i canonical sekcije
  (`SeoTitleStrategy`) i nije u sitemap-u, a udruženje bez sajta, mejla, objava i članica je `noindex` (`Organization::indexable`); kod koji dira `localStorage`/`window` mora da radi i na serveru. Angular Material M3 (`mat.theme` u
  `src/styles.scss`, boje i tokeni u `src/theme/styles/colors.scss`, preneti iz statičke naslovne). Bez biblioteke za prevode: sav tekst je na
  srpskom, direktno u šablonima; duži sadržaj stranica je u `src/app/content/*.ts`. Port 5190, `/api` ide preko `proxy.conf.json` na `127.0.0.1:8190`.
- `backend/`: Laravel 13 API, prefiks tabela `fk_` (`DB_PREFIX`), MySQL lokalno (baza `fiskultura`, testovi `fiskultura_test`) i na serveru.
  Mejl: SMTP `obavestenja@fiskultura.rs` (lozinka samo u `backend/.env` i na serveru; lokalno
  `MAIL_MAILER=log`, za probu slanja `smtp`). Auth: JWT access (60 min) + refresh sa rotacijom kao u
  evidencija-fv, uloge `user` / `author` / `editor` / `admin`, middleware `jwt` i `role:...`,
  potvrda mejla i nova lozinka preko `UserTokenService` (u bazi samo hash). Rute: `docs/api-rute.md`.
  AI (sažetak debate, nacrt odgovora): `App\Services\Ai\Assistant` → `ClaudeAssistant` (Anthropic PHP SDK,
  `claude-haiku-5-5` (jeftin; `effort: low`, najviše 4 pretrage interneta po pozivu), ključ `ANTHROPIC_API_KEY` samo u `.env`); AI uvek pravi nacrt koji urednik ili moderator
  odobrava, u testovima se `Assistant` zamenjuje lažnim. Autor u adminu vidi samo pitanja dodeljena njemu.
  **AI trošak plaća vlasnik lično**: najjeftiniji model, bez AI poslova u rasporedu osim `sources:check` i
  `suggestions:draft` (jednom dnevno), bez petlji koje ponavljaju neuspele nacrte. Ostali AI i dugi poslovi su ručni
  (`App\Services\ManualJobs`, admin `/admin/poslovi` „Ručni i AI poslovi” (tab „Podešavanja” u admin meniju), `POST api/admin/jobs/{job}/run`, radi posle odgovora,
  jedan istovremeno); novi AI posao ide tamo, ne u `Schedule`.
  Kolumne i autorski tekstovi („Priče kolega”, `/tekstovi`, `features/articles`): svaki tekst je potpisan nalogom autora
  (potpis `byline` obavezan pre slanja), urednik vraća sa napomenom ili objavljuje; blok `app-articles-showcase` stoji na
  naslovnoj i na vrhu `/vesti`. Ključevi indeksa u migracijama najviše 1000 bajtova (server je MyISAM).
  Svaki mejl korisniku prati upis u notifikacije (`App\Services\Inbox::record`, stranica `/notifikacije`, zvonce u meniju). Autor vesti i onaj ko ju je objavio (`news.published_by`)
  ne dobijaju mejl o toj vesti (ni „nova vest” ni servisnu informaciju).
  Lokalni nalozi (seed): `admin@`, `urednik@`, `autor@`, `korisnik@fiskultura.test`, lozinka `lozinka123`.

Isti obrasci kao `D:\Playground\Angular\evidencija-fv` (auth, kontroleri, deploy) i
`D:\Playground\Angular\kosarkaska-evidencija` (`features/rules` — igraonica pravila, kviz, SVG
sličice) — pogledaj te repoe ako nešto ovde nije eksplicitno napisano. Igraonice sportova ovde
dele `features/sports/rules-kit` (stranica, dijalog kartice, napredak, prikaz sličica); novi sport
daje samo `rules-content.ts`, `rule-picture`, `rule-defs` i omotač sa `RulesSport` (`RULES_SPORT`).
Plan prelaska na Material po iteracijama: `docs/zadaci.md` #62.
Zaglavlje je `mat-toolbar` (`TOOLBAR_IMPORTS` iz `theme/ui/toolbar`), admin meni je `mat-sidenav` (`SIDENAV_IMPORTS` i
`wideScreen()` iz `theme/ui/sidenav`: na desktopu `side` i lepljiv, na telefonu `over` ispod zaglavlja).

## Working conventions

- Sva komunikacija sa korisnikom ide isključivo na srpskom (latinica). Kod i identifikatori su na
  engleskom; rute i slug-ovi na srpskom (`/vesti`, `/udruzenja`, `/sportovi`).
- Bez komentara u kodu. Preserve unrelated user changes in the working tree.
- Angular: `input()`/`output()`/`model()`, `inject()`, `@if`/`@for`, `[class.x]`, bez `NgModule`-a,
  bez `standalone: true`, bez getter/setter-a, stanje u `signal()`/`computed()`, čitanje sa API-ja
  preko `httpResource`. Spiskovi koji se ne menjaju često (ustanove, opštine, šifarnici) učitavaju se lazy jednom
  i čuvaju u servisu (`providedIn: 'root'`) u signalu (npr. `InstitutionStore`), pa se filtriranje i paginacija
  rade na frontendu; isti spisak se ne traži od API-ja ponovo.
- Filteri u listama koriste `type: 'select-search'` (`shared/select-search`, kucanje sužava spisak) za duge spiskove
  (okrug, opština, mesto). Geografski obuhvat portala: cela Srbija (sa Kosovom i Metohijom) i Republika Srpska.
- Tema je u `src/theme/`: `styles/` (`colors.scss` tokeni i tamna tema, `buttons.scss`) i `ui/` (direktive i
  komponente koje prilagođavaju Material). Stil koji pripada jednoj komponenti ide u njen `styleUrl` (ili `styles`); `src/styles.scss` drži samo osnovni
  stil, raspored, pomoćne klase i Material override-e, a stilovi koje deli više komponenti su u `src/styles/_*.scss`
  (učitani na kraju `styles.scss` sa `meta.load-css`, redosled je bitan). Dugmad: u `imports` ide `BUTTON_IMPORTS` iz `theme/ui/button`, ne
  `MatButtonModule`; direktiva `AppButton` prima `theme="primary|secondary|tertiary|danger"` i
  `size="xs|sm|md|lg|xl"` (podrazumevano `primary`, `md` = 44 px), zaobljenje 8 px; `wrap` za dugme sa dužim tekstom
  (više redova, levo, cela širina, npr. odgovor u kvizu), a ikonica uz tekst ide kao `<app-icon matButtonIcon>` (na kraju
  i `iconPositionEnd`), jer se ikonica unutar teksta na telefonu prikazuje bez teksta. `mat-flat-button` glavna
  akcija, `mat-stroked-button` sporedna; `theme="tertiary"` (neutralno) za česte akcije u listama (otvori tekst,
  istorija, prikaži više), da stranica ne bude previše plava; `theme="danger"` za brisanje. Boje preko tokena,
  ne `color="primary"` ni klase za boju dugmeta. Polja (input, select, textarea): `FORM_FIELD_IMPORTS` iz
  `theme/ui/form-field` umesto `MatFormFieldModule`, direktiva `AppFormField` na `mat-form-field` prima isti
  `size` (stilovi u `form-fields.scss`); prekidači (da/ne) su `mat-slide-toggle` sa `TOGGLE_IMPORTS` iz `theme/ui/toggle` (direktiva `AppToggle`, isti `size`, stilovi u `toggles.scss`), ne checkbox; visine i zaobljenje su zajednički u `sizes.scss`, pa su dugme i polje
  iste veličine uvek iste visine.
- Kartice su male i stoje jedna do druge (na telefonu dve u redu gde stane); dugačak sadržaj ide u modal, a
  kartica ima naziv i kratak tekst. Kartica je `<mat-card>` (`CARD_IMPORTS` iz `theme/ui/card`, stilovi u `cards.scss`,
  `appearance="outlined"` je podrazumevan): `accent="lime|sky|..."` daje boju (ikonica u `.tint-icon`), `tint` blagu pozadinu,
  `edge="left|top"` traku u boji, `size="sm|md|lg"` razmak. Redovi u listama (admin, notifikacije, pošta, dokumenti) su
  `<mat-list>` / `<mat-nav-list>` sa `<mat-list-item>` (`LIST_IMPORTS` iz `theme/ui/list`, stilovi u `lists.scss`):
  `variant="cards|divided"`, red `layout="stack|split|auto"`, `edge="primary|warn"`, `flush`, `hoverable`. Kartica koja se klikće je `<a appCardLink>` / `<button appCardLink>`
  oko `mat-card`, ne `(click)` na kartici. Forma u kartici: `<mat-card class="auth-card"><form class="auth-form">`.
  Oznake (oblast, status) su male labele, ne linkovi: `<mat-chip tone="ok|warn|muted|danger">` (`CHIP_IMPORTS` iz
  `theme/ui/chip`, stilovi u `chips.scss`), bez sopstvenih klasa za boju oznake. Telefon i mejl su `tel:` i `mailto:` linkovi
  (`telHref`), mejl se lomi pre „@” i ima dugme za kopiranje. Dugme „na vrh” (`app-back-to-top`) je globalno.
- Za ljude, ne za advokate: na vrhu ide sažetak „šta važi i šta se menja” jednostavnim rečima, a spisak
  propisa je ispod ili sklopljen. Link na propis vodi na navedeni član (`regulationTextUrl`, sidra
  `#clan_N` na paragraf.rs).
- Razmaci: klase `mb-1`…`mb-5` (4, 8, 12, 16, 24 px) iz `styles.scss`, ne `style="..."`. Tekst iznad kartica
  ili liste (npr. `result-count`) uvek ima razmak do njih. Bez `ngTemplateOutlet`: deo šablona koji se ponavlja
  postaje mala komponenta.
- **Mobile first**: većina posetilaca dolazi sa telefona. Osnovni stilovi su za telefon (od 360 px), šire
  ekrane dodaje `@media (min-width: ...)`; nikad obrnuto. Dodirne površine bar 44 px, bez horizontalnog
  skrola, modali na telefonu preko celog ekrana, filteri i forme u jednoj koloni. Svaka nova stranica se
  proverava na 360 px (svetla i tamna tema) pre PR-a.
- Liste sa filterima: filteri su `app-list-filters` (`shared/list-filters`, polja i opcije se prosleđuju kao
  `FilterField[]`, vrednosti u `values`, izmena kroz `filterChange`, sažetak i „Poništi filtere” su ugrađeni), a
  poseban raspored ide direktno u `app-filter-panel`. Javna i admin lista iste vrste su jedna komponenta sa
  nivoom pristupa (`app-news-list`, `[admin]` iz `data` rute), filteri u query parametrima (`queryFilters([...])`
  i `matchesSearch` iz `shared/list-filters/query-filters.ts`). Opcije reda su `app-options-menu` (tri tačke), a
  brisanje sa potvrdom ide kroz `DeleteService.confirmDelete` (`core/delete.service.ts`). Filteri idu u `app-filter-panel` (`shared/filter-panel`, sklopiv panel sa sažetkom
  izabranog u zaglavlju; na telefonu sklopljen i polja preko cele širine, na desktopu otvoren i polja u redu),
  a ispod njega `app-list-header` (`Ukupno: N` levo, glavna akcija desno). Duga lista koja treba da se skroluje
  ispod filtera ide u `app-scroll-area` (`[fill]="true"` zauzme ostatak ekrana, pa filteri i paginacija ostaju
  vidljivi). Paginacija je uvek `app-pagination` (`shared/pagination`, strelice i brojevi strana; na telefonu
  strelice i „Strana N / M”).
- Čekanje na API: svaki POST/PUT/PATCH/DELETE automatski podiže globalni loader koji blokira klikove (`busyInterceptor` i `app-busy-overlay`, `core/http/busy.ts`); AI pozivi šalju `{ context: aiBusy() }`, a posebna poruka ide kroz `busyContext('...')`, dok pozadinski poziv bez loadera šalje `busyContext(false)`. Komponente ne prave svoje overlay-e za čekanje.
- Fotografija korisnika: `app-photo-upload` (pregledač seče na kvadrat 800 px, server `UserPhoto` na 400×400 JPEG u `storage/app/private/photos`, isporuka `GET /api/photos/{fajl}`, ne u `public_html`), prikaz uvek kroz `app-user-avatar` (fotografija ili inicijali). Menja je korisnik u profilu, admin u „Izmena korisnika”, a urednik na `/admin/korisnici` (vidi listu, menja samo fotografiju).
- Telefon korisnika je obavezan svuda (registracija, završetak poziva, profil, admin forma; `app-phone-field` uvek sa zvezdicom, backend `required` + `PhoneNumber`).
- Korisnik ima niz škola (`schools`: `institution_id`, `name`, `share` = procenat angažovanja); `school` je izveden tekst. Infrastrukturu škole menja samo kolega kome je ta škola u profilu (izabrana sa spiska) ili urednik/admin.
- Svako odbacivanje i brisanje traži potvrdu (`ConfirmService` / `DeleteService.confirmDelete`). Vest iz predloga se
  pravi i menja u modalu (`NewsEditDialogService`, ista forma kao `/admin/vesti/:id`), bez napuštanja liste predloga.
- Svaki modal koristi `app-dialog-shell` (`shared/dialog-shell`): zaglavlje sa naslovom i X, telo (jedino se
  skroluje) i podnožje sa dugmadima (`dialogActions`); panel klasa `app-dialog-panel`, ne `mat-dialog-content`.
- Predlog koji liči na drugi predlog ili vest iste organizacije (±7 dana, sličan naslov, `SimilarSuggestions`) dobija oznaku
  „Liči na…” u listi predloga; spajanje i odbacivanje odlučuje urednik.
- Vesti se ređaju po datumu objave na izvoru (`news.sort_at` = `source_published_at`, najkasnije trenutak objave kod nas;
  bez izvora `published_at`, scope `newestFirst()`), ne po danu kad smo ih objavili. Uz link na izvor datum izvora je obavezan.
  Organizacija sa `news_sources = false` (npr. USPRV, samo politika) se ne čita za predloge (`newsSources: false` u JSON-u).
- Liste vesti otvaraju vest u modalu (`NewsDialogService`); `/vesti/:slug` ostaje stalni link (deljenje, SEO).
  „Objave“ kod udruženja vode na `/vesti?udruzenje=<slug>`, ne na stranicu udruženja.
- Linkovi udruženja su kartice sa ikonicom (`app-org-links`); link koji `organizations:check-links` označi
  kao `broken` je onemogućen. Blokade botova (Facebook 400, 403) su `unknown` i link ostaje aktivan.
- Dugme samo sa ikonicom: `<button app-icon-button icon="close" theme="neutral" label="Zatvori">` (`ICON_BUTTON_IMPORTS` iz `theme/ui/icon-button`, teme `neutral|primary|accent|danger|ghost`, isti `size`; stanja hover, focus, active i disabled su u `icon-buttons.scss`). Svaka adresa, telefon, mejl i sajt ide kroz `app-contact-item` (`kind="address|phone|email|web"`): link (mapa, `tel:`, `mailto:`), ikonica mape uz adresu, kopiranje i deljenje na telefonu; kad nema mesta, dodatne opcije idu u meni sa tri tačke.
- Ikonice: `<app-icon name="...">` (`shared/icon/icon.ts`): SVG fajlovi u `frontend/public/icons/`, prikaz kroz CSS masku (boja = `currentColor`,
  radi i u SSR-u); nova ikonica = fajl + ime u `ICON_NAMES`. Isti set kao u zakazivanju (Unicons line stil iz cln-spa, gde postoji).
- Prenete objave udruženja: sažetak svojim rečima + link na izvor, nikad kopiran tekst. Svaka preneta vest i svaka preuzeta slika uvek ima izvor (naziv) i link (`app-news-source`, RSS, mejlovi); dodatni izvori koje AI koristi idu u `news.extra_sources`. AI ne piše o samom izvoru („objava sadrži samo naslov”, „X je objavila prilog o…”; `NewsDrafter::thinPhrases()`): kad izvor ima malo teksta, pretražuje internet (`Assistant::researchJson`), a takav tekst se piše ponovo. Propisi, vesti i podaci (škole, ustanove) samo iz srpskih izvora, nikad iz Hrvatske, Crne Gore i okruženja; vežbe i stručni sadržaj mogu odasvud.
- Isti mejl (primalac + naslov + tekst bez linkova) ne ide dva puta u 30 dana: `DuplicateMailGuard` na `MessageSending`/`MessageSent`,
  tabela `sent_mails`; izuzeti su samo mejlovi koje korisnik sam traži ponovo (potvrda naloga, nova lozinka, pozivnica, potvrda pretplate).
- Vesti se pretplatnicima šalju samo kroz pregled novosti dva puta mesečno, nikad mejl za svaku vest ni nedeljni pregled
  (`notifications:send` šalje samo pozive na debatu); odmah idu samo servisne informacije.
- Newsletter (pregled novosti): `NewsletterService`, komanda `newsletter:send` (svakih 10 min) pravi broj 1. i 15. u mesecu u 8 h (sekcije: seminari/takmičenja/konkursi, vesti, tekstovi kolega) i šalje ga svim potvrđenim nalozima sa `users.newsletter = true` koji nisu otkazali obaveštenja (`subscriptions.unsubscribed_at`), u okviru `NOTIFY_HOURLY_LIMIT` (20 na sat ostaje za ostale mejlove). Odjavljenima jednom u 6 meseci stiže pitanje da li žele ponovo. Proba: `php artisan newsletter:send --to=adresa`.
- Ćirilica/latinica: tekst se piše i čuva latinicom; `ScriptService` (`core/script`) pri prikazu pretvara stranicu u izabrano pismo (DOM + MutationObserver, latinica→ćirilica i obrnuto), izbor se pamti u profilu (`user.script`, `PATCH /auth/me/script`) i u `localStorage`. Ono što ne sme da se pretvara (kod, oznake pisma, strani nazivi) dobija `translate="no"`; linkovi, mejlovi i domeni se ne diraju. Pretraga ćirilicom radi preko `toLatin` (filteri i `latinSearchInterceptor`).
- Servisne informacije: kad se objavi vest vrste takmičenje / seminar / konkurs, `service-info:send` (svakih 5 min) je odmah šalje kolegama sa `users.service_info` (nivo prema školama u profilu, okrug prema profilu) i školama sa mejlom koje odgovaraju `news.audience_level` (osnovna / srednja / obe; bez nivoa školama ne ide) i `news.audience_district` (prazno = cela Srbija). Nivo i okrug predlaže AI iz predloga, urednik ih menja u formi vesti. Školama se šalje samo kad je `SCHOOL_MAILING=true` (lokalno isključeno). Mejlovi škola: MPN uvoz, `institutions:find-emails` (sajtovi, prednost sekretar / opšti mejl) i kolege u profilu; mejl koji je upisao kolega ili urednik uvoz ne briše. Fakulteti i akademije (vojska, policija) su u `backend/database/data/institutions.json`, na serveru `python deploy/deploy.py --portal-institutions` (bez MPN-a). Pretraga ustanova zanemaruje „škola”, a „osnovna” / „srednja” traže po vrsti. Dopuna samo škola bez mejla: `institutions:import-mpn --emails [--type=osnovna|srednja]`, na serveru `python deploy/deploy.py --import-only --school-emails` (svaki korak je poseban kratak zahtev). MPN ne objavljuje mejlove ni sajtove škola: sajtove nalazi `institutions:find-websites` (AI pretraga samo srpskih izvora, po 8 škola, samo kad je AI siguran; nije u rasporedu nego se pokreće ručno i svaku školu traži samo jednom), a mejl sa sajta čita `SchoolEmailFinder`.
- Zaštita javnih formi: svaka forma bez prijave koja šalje mejl ili pravi zapis (registracija, zaboravljena lozinka, ponovna potvrda, kontakt, predlog vesti, osnivanje, pretplata) ima zamku `<app-honeypot [control]="form.controls.website" />` (`shared/honeypot`), a backend je proverava sa `Honeypot::tripped` (`App\Support\Honeypot`): bot dobija isti odgovor, ali se ništa ne upisuje ni ne šalje. Mejl za novu lozinku i ponovnu potvrdu ide najviše 3 puta na sat za istu adresu (`Honeypot::allowMail`). Svaki `throttle` u `routes/api.php` ima ime (`throttle:5,10,contact`), inače sve rute dele jedan brojač po IP-u / korisniku.
- Git: svaka grana se pravi iz `dev` i spaja nazad u `dev` kroz PR; **posle spajanja grana se briše** i na GitHub-u (repo to radi sam, `delete_branch_on_merge`) i lokalno (`git branch -d`, pa `git fetch -p`). Trajno ostaje samo `dev`.
- Ne dodavati tajne u repozitorijum.

## Local development

```bash
node dev.mjs                       # backend 8190 + frontend 5190
cd backend && php artisan test
cd frontend && npx ng build && npx ng test
```
