import { ModuleAccent } from '../portal-content';
import { IconName } from '../../shared/icon/icon';

export const REVIEW_MONTHS = 6;

export interface RuleChange {
  from: string;
  text: string;
  regulation: string;
}

export interface RuleMyth {
  myth: string;
  truth: string;
}

export interface RulePrevious {
  period: string;
  text: string;
  regulation: string;
}

export interface RuleTimelineItem {
  date: string;
  text: string;
  regulations: string[];
}

export interface RuleLink {
  label: string;
  route: string;
}

export interface RuleTopic {
  slug: string;
  title: string;
  cardTitle: string;
  accent: ModuleAccent;
  icon: IconName;
  card: string;
  short: string;
  change?: string;
  since: string;
  now: string;
  regulations: string[];
  upcoming: RuleChange[];
  myths: RuleMyth[];
  previous: RulePrevious[];
  story: string;
  timeline: RuleTimelineItem[];
  links: RuleLink[];
  checkedAt: string;
  reviewedBy: string;
  aiAssisted: boolean;
}

export const RULE_TOPICS: RuleTopic[] = [
  {
    slug: 'fond-casova',
    title: 'Fond časova fizičkog i zdravstvenog vaspitanja',
    cardTitle: 'Fond časova',
    accent: 'primary',
    icon: 'chart',
    card: '1–4, 7. i 8. razred imaju 3 časa nedeljno, 5. i 6. razred 2 časa i obavezne fizičke aktivnosti; od 2027/28. i 5. i 6. razred dobijaju 3 časa.',
    short: '3 časa nedeljno; 5. i 6. razred 2 + OFA',
    change: '2027/28.',
    since: 'školska 2026/27.',
    now: [
      'Broj časova propisuje **plan nastave i učenja** za svaki razred. U školskoj 2026/27. važi:',
      '- **1–4. razred:** 3 časa nedeljno, 108 godišnje.\n- **5. i 6. razred:** 2 časa nedeljno (72 godišnje) i **obavezne fizičke aktivnosti** 1,5 čas nedeljno (54 godišnje), koje se ostvaruju u okviru predmeta.\n- **7. razred:** 3 časa nedeljno, 108 godišnje.\n- **8. razred:** 3 časa nedeljno, 102 godišnje (školska godina je kraća zbog završnog ispita).\n- **Gimnazija:** 2 časa nedeljno, 74 godišnje, u IV razredu 66.',
      'Za srednje stručne škole fond zavisi od obrazovnog profila; piše u planu za taj profil.',
    ].join('\n\n'),
    regulations: ['program-1-2017', 'program-5-6-2018', 'plan-7-8-2018', 'gimnazija-2020'],
    upcoming: [
      {
        from: '2027/28.',
        text: '**5. i 6. razred dobijaju 3 časa nedeljno (108 godišnje).** Obavezne fizičke aktivnosti više nisu u planu; zamenjuje ih treći čas predmeta.',
        regulation: 'program-5-6-izmene-2026',
      },
      {
        from: '2027/28.',
        text: 'Nov plan za 7. i 8. razred menja druge predmete; **fond FZV ostaje 3 časa** (108, odnosno 102).',
        regulation: 'plan-7-8-izmena-2026',
      },
    ],
    myths: [
      {
        myth: 'Fizičko u 7. i 8. razredu ima 2 časa nedeljno.',
        truth: 'To je važilo po planu iz 2007. Od školske 2020/21. u 7. razredu i od 2021/22. u 8. razredu predmet ima **3 časa nedeljno**.',
      },
      {
        myth: 'Treći čas je „izabrani sport”.',
        truth: 'Obavezni izborni predmet „Fizičko vaspitanje – izabrani sport” postojao je po planu iz 2007. Novi planovi ga nemaju; nestao je postepeno, u 5. razredu od 2018/19, a u 8. od 2021/22. Danas je sve **jedan predmet, Fizičko i zdravstveno vaspitanje**.',
      },
      {
        myth: 'Obavezne fizičke aktivnosti su vannastavna aktivnost i ne ulaze u fond.',
        truth: 'Obavezne fizičke aktivnosti (54 časa godišnje) u 5. i 6. razredu deo su predmeta i ostvaruju se **u okviru predmeta**. Važe do kraja 2026/27; od 2027/28. umesto njih predmet ima 3 časa.',
      },
      {
        myth: 'Predmet se zove „fizičko vaspitanje”.',
        truth: 'Od novih programa (1. i 5. razred od 2018/19) predmet se zove **Fizičko i zdravstveno vaspitanje**. Tako ga treba pisati u planovima, dnevniku i rešenjima.',
      },
    ],
    previous: [
      {
        period: '2007/08 – 2020/21. (5–8. razred, uvođeno i ukidano po razredima)',
        text: '**Fizičko vaspitanje 2 časa nedeljno** (72, u 8. razredu 68) i obavezni izborni predmet **„Fizičko vaspitanje – izabrani sport” 1 čas nedeljno**.',
        regulation: 'plan-5-8-2007',
      },
      {
        period: '2005/06 – 2020/21. (1–4. razred)',
        text: 'Fizičko vaspitanje 3 časa nedeljno, 108 godišnje – isti fond kao danas.',
        regulation: 'plan-1-4-2005',
      },
    ],
    story: [
      'Fond časova se nije menjao odjednom, nego **po generacijama**: nov plan počne u jednom razredu i svake godine se pomeri razred više. Zato su u istoj školi nekoliko godina istovremeno važila dva plana, pa je lako ostati pri onome što je važilo kad smo počinjali da radimo.',
      'Po planu iz 2007. učenik od 5. do 8. razreda imao je **dva predmeta**: Fizičko vaspitanje (2 časa) i Fizičko vaspitanje – izabrani sport (1 čas). Reforma koja je počela 2018. spojila je kretanje u **jedan predmet, Fizičko i zdravstveno vaspitanje**. U 5. i 6. razredu treći čas je zamenjen obaveznim fizičkim aktivnostima (1,5 čas nedeljno u okviru predmeta), a u 7. i 8. razredu predmet je dobio pun fond od **3 časa**.',
      'Izmena iz 2026. izjednačava drugi ciklus: **od 2027/28. i 5. i 6. razred imaju 3 časa**, a obavezne fizičke aktivnosti prestaju. U 1–4. razredu fond je od 2005. isti, 3 časa nedeljno.',
    ].join('\n\n'),
    timeline: [
      { date: '2027/28.', text: '5. i 6. razred: 3 časa nedeljno (108); obavezne fizičke aktivnosti prestaju. Novi programi za 1. i 5. razred.', regulations: ['program-5-6-izmene-2026', 'program-1-2026'] },
      { date: '2021/22.', text: '8. razred: Fizičko i zdravstveno vaspitanje 3 časa (102) umesto 2 časa i izabranog sporta. Poslednji razred prelazi na nov plan.', regulations: ['plan-7-8-2018'] },
      { date: '2020/21.', text: '7. razred: Fizičko i zdravstveno vaspitanje 3 časa (108).', regulations: ['plan-7-8-2018'] },
      { date: '2019/20.', text: '6. razred: 2 časa i obavezne fizičke aktivnosti 1,5 čas nedeljno.', regulations: ['program-5-6-2018'] },
      { date: '2018/19.', text: '5. razred: 2 časa i obavezne fizičke aktivnosti 1,5 čas nedeljno; 1. razred: 3 časa. Predmet dobija naziv Fizičko i zdravstveno vaspitanje.', regulations: ['program-5-6-2018', 'program-1-2017'] },
      { date: '2007/08 – 2010/11.', text: 'Plan za 5–8. razred uvodi se po razredima: Fizičko vaspitanje 2 časa i Fizičko vaspitanje – izabrani sport 1 čas.', regulations: ['plan-5-8-2007'] },
      { date: '2005/06.', text: 'Plan za 1–4. razred: Fizičko vaspitanje 3 časa nedeljno (2. i 4. razred od 2006/07).', regulations: ['plan-1-4-2005'] },
    ],
    links: [
      { label: 'Ishodi i teme po razredima', route: '/ishodi' },
      { label: 'Koliko časova planirati u 2026/27?', route: '/pitanja/koliko-casova-fizickog-planirati-2026-27' },
    ],
    checkedAt: '2026-11-06',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
  {
    slug: 'programi-i-ishodi',
    title: 'Programi nastave i učenja i ishodi',
    cardTitle: 'Programi i ishodi',
    accent: 'violet',
    icon: 'book',
    card: 'U svim razredima važe programi sa ishodima (od 2018/19. do 2021/22); od 2027/28. novi programi za 1. i 5. razred i I razred gimnazije.',
    short: 'Programi sa ishodima u svim razredima',
    change: '2027/28.',
    since: 'školska 2026/27.',
    now: [
      'Svaki razred ima **program nastave i učenja**: cilj predmeta, **ishode** (šta učenik ume na kraju razreda), oblasti, teme i sadržaje. Programi su uvođeni po razredima:',
      '- **1. razred** od 2018/19, **2.** od 2019/20, **3.** od 2020/21, **4.** od 2021/22.\n- **5. razred** od 2018/19, **6.** od 2019/20, **7.** od 2020/21, **8.** od 2021/22.\n- **Gimnazija:** pravilnik iz 2020. („Prosvetni glasnik” 4/2020).',
      'U 1–4. razredu broj časova po temama planira nastavnik prema uslovima rada; program ga ne propisuje. Ishodi, teme i sadržaji za svaki razred su na stranici **Ishodi po razredima**, sa linkom na zvanični tekst.',
    ].join('\n\n'),
    regulations: ['program-1-2017', 'program-2-2018', 'program-3-2019', 'program-4-2019', 'program-5-6-2018', 'program-6-2019', 'program-7-2019', 'program-8-2019', 'gimnazija-2020'],
    upcoming: [
      { from: '2027/28.', text: 'Nov program za **1. razred**.', regulation: 'program-1-2026' },
      { from: '2027/28.', text: 'Nov program za **5. razred** (i 3 časa nedeljno u 5. i 6. razredu).', regulation: 'program-5-6-izmene-2026' },
      { from: '2027/28.', text: 'Nov program za **I razred gimnazije**.', regulation: 'gimnazija-izmena-2026' },
    ],
    myths: [
      {
        myth: 'Planira se po starom programu, sa operativnim zadacima i spiskom nastavnih jedinica.',
        truth: 'Stari programi (2004–2010) ne važe ni u jednom razredu od školske 2021/22. Planira se po **ishodima** iz važećeg programa.',
      },
      {
        myth: 'Program propisuje tačan broj časova za svaku temu i u nižim razredima.',
        truth: 'Za 1–4. razred program kaže da se broj časova po temama **planira na osnovu procene nastavnika**, prema uslovima rada.',
      },
    ],
    previous: [
      { period: 'do 2018/19. (1. razred), do 2019/20. (2. razred)', text: 'Program fizičkog vaspitanja za 1. i 2. razred.', regulation: 'program-1-2-2004' },
      { period: 'do 2020/21. (3. razred)', text: 'Plan za 1–4. razred i program za 3. razred.', regulation: 'plan-1-4-2005' },
      { period: 'do 2020/21. (4. razred)', text: 'Program fizičkog vaspitanja za 4. razred.', regulation: 'program-4-2006' },
      { period: '2007/08 – 2017/18. (5. razred)', text: 'Plan za drugi ciklus i program za 5. razred.', regulation: 'plan-5-8-2007' },
      { period: '2008/09 – 2018/19. (6. razred)', text: 'Program fizičkog vaspitanja za 6. razred.', regulation: 'program-6-2008' },
      { period: '2009/10 – 2019/20. (7. razred)', text: 'Program fizičkog vaspitanja za 7. razred.', regulation: 'program-7-2009' },
      { period: '2010/11 – 2020/21. (8. razred)', text: 'Program fizičkog vaspitanja za 8. razred.', regulation: 'program-8-2010' },
    ],
    story: [
      'Stari programi iz 2004–2010. bili su pisani kao **ciljevi, operativni zadaci i sadržaji** – nastavnik je znao šta treba da obradi. Reforma koja je počela 2018. uvela je **programe nastave i učenja usmerene na ishode**: polazi se od toga šta učenik treba da ume na kraju razreda, a teme i sadržaji su sredstvo da se to postigne.',
      'Novi programi uvođeni su generacijski: u 1. i 5. razredu 2018/19, a svake sledeće godine razred više, sve do 4. i 8. razreda 2021/22. Od tada stari programi ne važe ni u jednom razredu osnovne škole.',
      'Od 2027/28. kreće sledeći krug: novi programi za 1. i 5. razred osnovne škole i za I razred gimnazije. Učenici koji su već krenuli po postojećem programu završavaju po njemu.',
    ].join('\n\n'),
    timeline: [
      { date: '2027/28.', text: 'Novi programi za 1. i 5. razred OŠ i I razred gimnazije.', regulations: ['program-1-2026', 'program-5-6-izmene-2026', 'gimnazija-izmena-2026'] },
      { date: '2021/22.', text: 'Programi sa ishodima u 4. i 8. razredu – svi razredi OŠ rade po novim programima.', regulations: ['program-4-2019', 'program-8-2019'] },
      { date: '2020/21.', text: 'Programi sa ishodima u 3. i 7. razredu; nov pravilnik za gimnaziju.', regulations: ['program-3-2019', 'program-7-2019', 'gimnazija-2020'] },
      { date: '2019/20.', text: 'Programi sa ishodima u 2. i 6. razredu.', regulations: ['program-2-2018', 'program-6-2019'] },
      { date: '2018/19.', text: 'Prvi programi nastave i učenja sa ishodima: 1. i 5. razred.', regulations: ['program-1-2017', 'program-5-6-2018'] },
      { date: '2004–2010.', text: 'Nastavni programi fizičkog vaspitanja po razredima (ciljevi, operativni zadaci, sadržaji).', regulations: ['program-1-2-2004', 'plan-1-4-2005', 'program-4-2006', 'plan-5-8-2007', 'program-6-2008', 'program-7-2009', 'program-8-2010'] },
    ],
    links: [{ label: 'Ishodi po razredima', route: '/ishodi' }],
    checkedAt: '2026-11-06',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
  {
    slug: 'oslobadjanje',
    title: 'Oslobađanje od praktičnog dela nastave fizičkog i zdravstvenog vaspitanja',
    cardTitle: 'Oslobađanje od vežbanja',
    accent: 'rose',
    icon: 'heart',
    card: 'Direktor odlučuje na predlog izabranog lekara, privremeno ili za jednu školsku godinu, potpuno ili delimično. Oslobođeni učenik se ocenjuje iz teorijskih znanja.',
    short: 'Direktor, na predlog lekara; ocena iz teorije',
    since: '2017. (osnovna), 4. 11. 2023. (srednja)',
    now: 'Učenik može biti oslobođen **samo praktičnog dela** nastave fizičkog i zdravstvenog vaspitanja, ne predmeta. Pravila su ista u osnovnoj i srednjoj školi:\n\n- **Ko odlučuje:** **direktor** škole.\n- **Na čiji predlog:** **izabranog lekara** učenika. Lekar samo predlaže; bez odluke direktora učenik nije oslobođen.\n- **Koliko dugo:** **privremeno** (npr. posle povrede ili bolesti) ili **za određenu školsku godinu**. Za narednu godinu potrebna je nova odluka.\n- **Koliko:** **potpuno** (ceo praktični deo) ili **delimično** (samo deo vežbanja).\n- **Ocena:** oslobođeni učenik se **ocenjuje na osnovu teorijskih znanja**, u skladu sa programom predmeta. Nije „neocenjen”.\n\nPravilnici o ocenjivanju (2024) nemaju posebna pravila za oslobođene učenike, pa važe opšta: u osnovnoj školi najmanje **4 ocene u polugodištu**, u srednjoj najmanje **3**. Pravilnici o evidenciji (2022) nemaju posebnu rubriku za njih: ocene iz teorijskog dela upisuju se u dnevnik kao i ostale, a osnov je odluka direktora.\n\nIzuzetak: učenik **srednje škole osnovane za potrebe unutrašnjih poslova** ne može biti oslobođen.',
    regulations: [
      'zoov',
      'zsov',
      'ocenjivanje-os-2024',
      'ocenjivanje-ss-2024',
      'evidencija-os-2022',
      'evidencija-ss-2022',
    ],
    upcoming: [],
    myths: [
      {
        myth: 'Lekarsko uverenje samo po sebi oslobađa učenika vežbanja.',
        truth: 'Izabrani lekar daje samo **predlog**. Učenika oslobađa **direktor** svojom odlukom; do tada učenik nije oslobođen.',
      },
      {
        myth: 'Oslobođeni učenik se ne ocenjuje iz fizičkog.',
        truth: 'Ocenjuje se, **na osnovu teorijskih znanja**, u skladu sa programom predmeta. Oslobođen je praktičnog dela nastave, ne predmeta.',
      },
      {
        myth: 'O oslobađanju odlučuje nastavničko veće ili nastavnik fizičkog.',
        truth: 'Tako je bilo ranije (u osnovnoj školi do 2017, u srednjoj do novembra 2023). Danas u obe vrste škola odluku donosi **direktor**, na predlog izabranog lekara.',
      },
      {
        myth: 'Kad je jednom oslobođen, učenik je oslobođen do kraja škole.',
        truth: 'Oslobađanje je **privremeno ili za određenu školsku godinu**. Za svaku narednu godinu potrebni su nov predlog lekara i nova odluka direktora.',
      },
    ],
    previous: [
      {
        period: '2013/14 – 3. 11. 2023. (srednja škola)',
        text: 'Učenik se zbog bolesti ili invaliditeta oslobađa **nastave fizičkog vaspitanja**, delimično ili u celini. O oslobađanju **i o ocenjivanju** odlučuje **nastavničko veće**, na predlog izabranog lekara. Učenicima sa invaliditetom nastava se prilagođava.',
        regulation: 'zsov',
      },
      {
        period: '2013/14 – 2017. (osnovna škola)',
        text: 'Oslobađanje od **nastave fizičkog vaspitanja** (ne samo praktičnog dela). Odluku donosi **nastavničko veće** na predlog izabranog lekara; zakon ne kaže kako se oslobođeni učenik ocenjuje.',
        regulation: 'zoov',
      },
      {
        period: 'do 2012/13. (osnovna škola)',
        text: 'Oslobađanje od **savlađivanja programa fizičkog vaspitanja**, u celini ili delimično. Odluku donosi **nastavničko veće** na predlog lekara.',
        regulation: 'zakon-o-osnovnoj-skoli-1992',
      },
      {
        period: 'do 2012/13. (srednja škola)',
        text: 'Oslobađanje zbog bolesti ili telesnog nedostatka. O oslobađanju **i ocenjivanju** odlučuje **nastavničko veće** na predlog lekara.',
        regulation: 'zakon-o-srednjoj-skoli-1992',
      },
    ],
    story: 'Po starim zakonima iz 1992. o oslobađanju je odlučivalo **nastavničko veće**, na predlog lekara. U osnovnoj školi učenik je mogao biti oslobođen **celog programa fizičkog vaspitanja**, a u srednjoj je nastavničko veće odlučivalo i o tome kako se takav učenik ocenjuje, pa je praksa bila različita od škole do škole.\n\nZakoni iz 2013. (primena od 2013/14) zadržali su nastavničko veće, ali predlog daje **izabrani lekar** učenika. U osnovnoj školi izmena iz 2017. donela je današnje pravilo: oslobađa se **samo praktičnog dela** nastave, odluku donosi **direktor**, a učenik se **ocenjuje iz teorijskih znanja**.\n\nSrednje škole su isto pravilo dobile izmenom zakona koja važi od **4. novembra 2023**. Do tada je u srednjoj školi i dalje odlučivalo nastavničko veće, i o oslobađanju i o ocenjivanju. Od tada su pravila u osnovnoj i srednjoj školi ista.',
    timeline: [
      {
        date: '2023 (4. 11.)',
        text: 'Srednja škola: oslobađanje samo od praktičnog dela, odlučuje direktor na predlog izabranog lekara, ocena iz teorijskih znanja; izuzetak su škole za potrebe unutrašnjih poslova.',
        regulations: ['zsov'],
      },
      {
        date: '2017.',
        text: 'Osnovna škola: oslobađanje samo od praktičnog dela nastave, odlučuje direktor, ocena iz teorijskih znanja.',
        regulations: ['zoov'],
      },
      {
        date: '2013/14.',
        text: 'Novi zakoni o osnovnom i srednjem obrazovanju: i dalje odlučuje nastavničko veće, ali na predlog izabranog lekara.',
        regulations: ['zoov', 'zsov', 'zakon-o-osnovnoj-skoli-1992', 'zakon-o-srednjoj-skoli-1992'],
      },
      {
        date: '1992.',
        text: 'Zakoni o osnovnoj i srednjoj školi: oslobađanje od fizičkog vaspitanja odlukom nastavničkog veća na predlog lekara.',
        regulations: ['zakon-o-osnovnoj-skoli-1992', 'zakon-o-srednjoj-skoli-1992'],
      },
    ],
    links: [
      {
        label: 'Svi propisi',
        route: '/propisi',
      },
    ],
    checkedAt: '2026-12-02',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
  {
    slug: 'ocenjivanje',
    title: 'Ocenjivanje u fizičkom i zdravstvenom vaspitanju',
    cardTitle: 'Ocenjivanje',
    accent: 'orange',
    icon: 'checklist',
    card: 'Najmanje 4 ocene u polugodištu u osnovnoj, 3 u srednjoj; 1. razred opisno. Ocenjuju se sposobnosti, spretnost i napredak, a inicijalno procenjivanje se ne ocenjuje.',
    short: '4 ocene (OŠ), 3 (SŠ) u polugodištu; 1. razred opisno',
    since: '10. februar 2024.',
    now: 'Ocenjivanje uređuju dva pravilnika iz februara 2024: jedan za **osnovnu**, drugi za **srednju školu** (oba „Sl. glasnik RS” 10/2024). Za fizičko i zdravstveno vaspitanje u školskoj 2026/27. važi:\n\n- **1. razred:** samo **opisne ocene**, i tokom godine i na kraju. Opisna ocena pokazuje napredovanje u ostvarivanju ishoda, angažovanje i preporuku šta dalje.\n- **2–8. razred i srednja škola:** tokom godine opisno i brojčano, a zaključna ocena je **brojčana** (1–5).\n- **Šta se ocenjuje:** polazi se od učenikovih **sposobnosti, spretnosti i umešnosti**. Ako učenik nema razvijene posebne sposobnosti, gleda se njegov **lični napredak** u odnosu na ranija postignuća, a naročito **angažovanje** na času.\n- **Broj ocena u polugodištu:** u osnovnoj najmanje **4** (2 ako predmet ima 1 čas nedeljno), u srednjoj najmanje **3** (2 ako predmet ima manje od 2 časa nedeljno). Bez toga zaključna ocena ne može da se utvrdi, osim kad zbog ugroženosti bezbednosti i zdravlja nije bilo moguće oceniti učenika.\n- **Inicijalno procenjivanje:** na početku godine, u osnovnoj po pravilu **do kraja 3. nedelje**. Rezultat se **ne ocenjuje** (u srednjoj se ne ocenjuje brojčano); beleži se u pedagoškoj dokumentaciji i služi za planiranje.\n- **Formativno i sumativno:** beleške o napretku, angažovanju i preporukama (formativno) vode se u **pedagoškoj dokumentaciji nastavnika**. Ocene na kraju teme ili polugodišta (sumativno) su po pravilu brojčane i upisuju se u **dnevnik**.\n- **Zaključna ocena:** ne može biti **manja** od ocene koja odgovara proseku svih ocena (npr. prosek 4,50 → odličan). U osnovnoj ne može biti **veća** od najveće pojedinačne ocene u dnevniku. Predlaže je nastavnik, a utvrđuje odeljenjsko veće.\n- **Učenik oslobođen praktičnog dela** (odluka direktora na predlog izabranog lekara) ocenjuje se iz **teorijskih znanja**, po programu predmeta.\n\n**Vladanje i ocena iz fizičkog su odvojeni:** ocena iz predmeta ne sme da se smanji zbog lošeg ponašanja, a ocene iz predmeta ne utiču na vladanje. Ali ocena iz vladanja je od 2. razreda osnovne i u srednjoj školi **brojčana i ulazi u opšti uspeh**.',
    regulations: ['ocenjivanje-os-2024', 'ocenjivanje-ss-2024', 'zosov', 'zoov', 'zsov'],
    upcoming: [],
    myths: [
      {
        myth: 'Ocena iz fizičkog zavisi samo od rezultata na testovima i normi.',
        truth: 'Ocenjuje se polazeći od **sposobnosti, spretnosti i umešnosti** učenika. Ako učenik nema razvijene posebne sposobnosti, uzima se u obzir njegov **lični napredak** i naročito **angažovanje** na času.',
      },
      {
        myth: 'Inicijalni test na početku godine upisuje se kao ocena.',
        truth: 'Rezultat inicijalnog procenjivanja **se ne ocenjuje** (u srednjoj se ne ocenjuje brojčano). Beleži se u pedagoškoj dokumentaciji, služi za planiranje, a učenik dobija povratnu informaciju.',
      },
      {
        myth: 'Učenik oslobođen fizičkog se ne ocenjuje.',
        truth: 'Oslobađa se samo **praktičnog dela** nastave, privremeno ili za školsku godinu. Takav učenik se **ocenjuje iz teorijskih znanja**, u skladu sa programom predmeta.',
      },
      {
        myth: 'Nastavnik može da smanji ocenu iz fizičkog zbog lošeg ponašanja.',
        truth: 'Ne može. Ocena iz predmeta ne sme da se umanji zbog **neprimerenog ponašanja u školi** ili odnosa prema vannastavnim aktivnostima. Za ponašanje postoji ocena iz vladanja.',
      },
      {
        myth: 'Vladanje u osnovnoj školi ulazi u prosek tek od 6. razreda.',
        truth: 'To je važilo do februara 2024. Danas je vladanje od **2. razreda brojčano i ulazi u opšti uspeh**; samo u 1. razredu je opisno i ne utiče na uspeh.',
      },
      {
        myth: 'Zaključna ocena je tačno prosek svih ocena.',
        truth: 'Prosek je **donja granica**: zaključna ocena ne može biti manja od ocene koja odgovara proseku. Može biti i veća, a u osnovnoj ne veća od najveće pojedinačne ocene u dnevniku.',
      },
    ],
    previous: [
      {
        period: '2019/20 – 9. 2. 2024. (osnovna škola)',
        text: 'Pravilnik iz 2019: najmanje 4 ocene u polugodištu i isto pravilo za fizičko (sposobnosti, spretnost, napredak). Inicijalno procenjivanje bez propisanog roka. **Vladanje** se do 5. razreda ocenjivalo opisno i nije ulazilo u opšti uspeh; brojčano i u opšti uspeh od 6. razreda.',
        regulation: 'ocenjivanje-os-2019',
      },
      {
        period: '2015 – 9. 2. 2024. (srednja škola)',
        text: 'Pravilnik iz 2015: ocenjivanje uz uvažavanje sposobnosti, spretnosti i umešnosti; inicijalno procenjivanje se ne ocenjuje brojčano. Vladanje opisno tokom polugodišta, brojčano na kraju, i ulazilo je u opšti uspeh.',
        regulation: 'ocenjivanje-ss-2015',
      },
      {
        period: 'do 2019/20. (generacije koje su 2019/20. bile u 3, 4, 7. i 8. razredu do kraja ciklusa)',
        text: 'Pravilnik o ocenjivanju u osnovnoj školi iz 2013.',
        regulation: 'ocenjivanje-os-2013',
      },
    ],
    story: 'Pravilnik za osnovnu školu iz 2019. (primena od 2019/20) pratio je nove programe koji polaze od **ishoda**: ocenjivanje je podeljeno na **formativno** – stalno praćenje napretka i povratnu informaciju – i **sumativno**, ocenu na kraju celine ili polugodišta. Za fizičko je već tada pisalo da se polazi od sposobnosti, spretnosti i umešnosti, a kod učenika bez posebnih sposobnosti od ličnog napretka i angažovanja.\n\nIzmene Zakona o osnovama sistema obrazovanja i vaspitanja iz 2023. promenile su **vladanje**: od 2. razreda osnovne škole ocenjuje se brojčano i ulazi u opšti uspeh (ranije tek od 6. razreda). Zato su u februaru 2024. doneti novi pravilnici i za osnovnu i za srednju školu. Pravilo za fizičko ostalo je isto, a u osnovnoj je dodat rok za inicijalno procenjivanje – do kraja treće nedelje.\n\nZa nastavnika to znači: na početku godine učenici i roditelji se obaveštavaju o kriterijumima i načinu ocenjivanja, ocene se ravnomerno skupljaju tokom polugodišta, a beleške o napretku vode se u pedagoškoj dokumentaciji. Učeniku koji redovno dolazi, a nema dovoljno ocena, nastavnik mora da organizuje ocenjivanje do kraja polugodišta.',
    timeline: [
      {
        date: '2024. (10. februar)',
        text: 'Novi pravilnici o ocenjivanju za osnovnu i srednju školu: vladanje brojčano od 2. razreda, u osnovnoj rok za inicijalno procenjivanje do kraja 3. nedelje, u srednjoj najmanje 3 ocene u polugodištu.',
        regulations: ['ocenjivanje-os-2024', 'ocenjivanje-ss-2024'],
      },
      {
        date: '2023.',
        text: 'Izmene ZOSOV: vladanje od 2. razreda osnovne i u svim razredima srednje škole brojčano i ulazi u opšti uspeh; u 1. razredu opisno.',
        regulations: ['zosov'],
      },
      {
        date: '2019/20.',
        text: 'Nov pravilnik za osnovnu školu: formativno i sumativno ocenjivanje usklađeno sa ishodima. Generacije u 3, 4, 7. i 8. razredu završavaju ciklus po pravilniku iz 2013.',
        regulations: ['ocenjivanje-os-2019', 'ocenjivanje-os-2013'],
      },
      {
        date: '2015.',
        text: 'Pravilnik o ocenjivanju u srednjoj školi.',
        regulations: ['ocenjivanje-ss-2015'],
      },
      {
        date: '2013.',
        text: 'Pravilnik o ocenjivanju u osnovnoj školi.',
        regulations: ['ocenjivanje-os-2013'],
      },
    ],
    links: [
      {
        label: 'Ishodi po razredima',
        route: '/ishodi',
      },
    ],
    checkedAt: '2026-12-02',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
  {
    slug: 'norma',
    title: 'Norma i 40-časovna radna nedelja nastavnika',
    cardTitle: 'Norma i 40 sati',
    accent: 'orange',
    icon: 'clock',
    card: '40 sati nedeljno: 24 časa neposrednog rada sa učenicima, od toga 20 časova nastave; sekcija, školski sport i priprema za takmičenja ulaze u normu.',
    short: '40 sati: 24 časa sa učenicima, 20 nastave',
    since: '7. 10. 2017. (zakon); pravilnici o normi iz 1992.',
    now: '**Radna nedelja nastavnika ima 40 sati** (ZOSOV, čl. 159). Od toga su **24 časa neposrednog rada sa učenicima, od čega 20 časova nastave**. Do 24 časa dopunjuju dopunska i dodatna nastava, sekcije, pripremni i drugi oblici rada (čl. 160). Kako je nedelja raspoređena za svakog nastavnika, škola određuje godišnjim planom rada.\n\n**Osnovna škola** (pravilnik o normi iz 1992):\n- Nastavnik fizičkog (predmetna nastava) ima **20 časova nastave** nedeljno. U 1–4. razredu fizičko predaje učitelj, u okviru svoje norme.\n- Ostala 4 časa neposrednog rada su npr. **sportske aktivnosti** (1 čas nedeljno, od 4. do 8. razreda), **slobodne aktivnosti, odnosno sekcija** (1 čas nedeljno po grupi), dopunska i dodatna nastava, priprema za takmičenja (1–3 dana), korektivni rad (1–2 časa), čas odeljenjskog starešine.\n- **10 časova** nedeljno za pripremu i planiranje. Preostalo vreme do 40 sati su ostali poslovi: evidencija, stručni organi, usavršavanje, saradnja sa roditeljima, dežurstvo, sportske i rekreativne aktivnosti učenika.\n\n**Srednja škola** (pravilnik o pedagoškoj normi):\n- **20 časova nastave** nedeljno. Normu od 18 časova imaju samo srpski jezik (jezik manjine), matematika i strani jezik.\n- Sekcije i sportske aktivnosti: **1 čas nedeljno za svaku aktivnost** (38 godišnje). Priprema za takmičenja: 1 čas (38 godišnje). Dodatni, odnosno dopunski rad: 1 čas.\n- **10 časova** nedeljno za pripremu, uključujući pismene pripreme za svaki čas.\n- U dvojezičnim odeljenjima norma je manja za 1 čas (10–20 učenika), odnosno za 2 časa (više od 20 učenika).\n\n**Rešenje:** direktor **svake školske godine** rešenjem utvrđuje da li radiš sa punim ili nepunim radnim vremenom, prema podeli časova (čl. 159). Ko u jednoj školi nema punu normu, radi sa nepunim radnim vremenom.',
    regulations: ['zosov', 'norma-os', 'norma-ss'],
    upcoming: [
      {
        from: 'nacrt (avgust 2026)',
        text: 'Nacrt izmena ZOSOV **nije usvojen**. U čl. 159 i 160 reči „izborni programi” menja u „izborni predmeti”. **40 sati, 24 časa i 20 časova nastave ostaju isti.**',
        regulation: 'zosov-nacrt-2026',
      },
    ],
    myths: [
      {
        myth: 'Norma je 20 časova, ostalo vreme je slobodno.',
        truth: 'Radna nedelja ima **40 sati**. Od toga su 24 časa neposrednog rada sa učenicima (20 časova nastave i do 4 časa drugih oblika rada), 10 časova za pripremu, a ostatak su ostali poslovi: evidencija, stručni organi, usavršavanje, roditelji, dežurstvo.',
      },
      {
        myth: 'Sekcija i školski sport su dobrovoljni i ne ulaze u normu.',
        truth: 'Ulaze. U osnovnoj školi sportske aktivnosti (1 čas nedeljno) i slobodne aktivnosti (1 čas po grupi) deo su 24 časa neposrednog rada. U srednjoj školi svaka sekcija ili sportska aktivnost nosi 1 čas nedeljno, a priprema za takmičenja još 1 čas.',
      },
      {
        myth: 'Rešenje o 40-časovnoj nedelji dobija se samo kad se nešto promeni.',
        truth: 'Direktor **svake školske godine** rešenjem utvrđuje da li nastavnik radi sa punim ili nepunim radnim vremenom, na osnovu podele časova (ZOSOV, čl. 159).',
      },
      {
        myth: 'Nastavnik nikad ne sme da ima više od 20 časova nastave.',
        truth: 'Izuzetno može. U osnovnoj školi do 26 časova, ako škola konkursom ne može da nađe nastavnika. U srednjoj do 24 časa, ako škola nema druge poslove neposrednog rada. Po zakonu, do 6 časova iz predmeta za koji škola nema stručno lice može se dati nastavnicima tog predmeta do kraja školske godine, kao rad preko norme.',
      },
    ],
    previous: [
      {
        period: '2009 – 6. 10. 2017.',
        text: 'Nastavnik izvodi **20 časova nastave i 4 časa drugih oblika neposrednog rada** (dopunski, dodatni, individualizovani, pripremni rad), što je 60 odsto radnog vremena. Direktor je i tada svake godine rešenjem utvrđivao puno ili nepuno radno vreme.',
        regulation: 'zosov-2009',
      },
    ],
    story: 'Pravilnici o normi su stari. Osnovna škola ima pravilnik iz **1992.** (izmenjen 2000), a srednja iz **1992.** (izmene 1997, 2000, 2019. i 2026). Zato u njima stoje nazivi kojih u današnjim planovima više nema, npr. „izborna nastava” u 7. i 8. razredu i „hor”. Brojevi časova za sekcije, sportske aktivnosti, takmičenja i pripremu i dalje važe.\n\nZakon se menjao. Po zakonu iz 2009. nastavnik je imao **20 časova nastave i 4 časa drugih oblika rada**, „60 odsto radnog vremena”. Zakon iz 2017. to piše kao **24 časa neposrednog rada, od čega 20 časova nastave**, a do 24 časa popunjavaju dopunska, dodatna, individualna i pripremna nastava i drugi oblici rada. Račun je isti: 20 + 4.\n\nI tada i sada direktor svake godine donosi rešenje o punom ili nepunom radnom vremenu, a raspored 40-časovne nedelje određuje godišnji plan rada škole. Jedina novina u srednjoj školi od 2026. je manja norma u dvojezičnim odeljenjima. Nacrt izmena zakona iz avgusta 2026. ne menja brojeve, samo naziv („izborni predmeti”).',
    timeline: [
      {
        date: '2026. (avgust)',
        text: 'Nacrt izmena ZOSOV (nije usvojen): samo „izborni programi” postaju „izborni predmeti”; norma ostaje ista.',
        regulations: ['zosov-nacrt-2026'],
      },
      {
        date: '2026. (jul)',
        text: 'Srednja škola: manja norma u dvojezičnim odeljenjima, za 1 ili 2 časa (PG 4/2026).',
        regulations: ['norma-ss'],
      },
      {
        date: '2019. (oktobar)',
        text: 'Srednja škola: norma 16 časova za računarske predmete u odeljenjima za učenike sa posebnim sposobnostima za računarstvo (PG 15/2019). Fizičkog se ne tiče.',
        regulations: ['norma-ss'],
      },
      {
        date: '2017. (7. oktobar)',
        text: 'Nov ZOSOV: 40 sati, 24 časa neposrednog rada od čega 20 časova nastave; rešenje o punom ili nepunom radnom vremenu svake školske godine.',
        regulations: ['zosov'],
      },
      {
        date: '2009 – 2017.',
        text: 'ZOSOV iz 2009: 20 časova nastave i 4 časa drugih oblika neposrednog rada (60 odsto radnog vremena).',
        regulations: ['zosov-2009'],
      },
      {
        date: '2000.',
        text: 'Izmene oba pravilnika o normi (PG 2/2000).',
        regulations: ['norma-os', 'norma-ss'],
      },
      {
        date: '1992.',
        text: 'Pravilnik o normi za osnovnu školu (PG 2/1992) i pravilnik o pedagoškoj normi za srednju školu (PG 1/1992): 40-časovna nedelja, 20 časova nastave, sekcije, sportske aktivnosti i priprema.',
        regulations: ['norma-os', 'norma-ss'],
      },
    ],
    links: [
      {
        label: 'Svi propisi',
        route: '/propisi',
      },
    ],
    checkedAt: '2026-12-02',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
  {
    slug: 'evidencija-i-dnevnik',
    title: 'Evidencija i elektronski dnevnik',
    cardTitle: 'Dnevnik i evidencija',
    accent: 'sky',
    icon: 'clipboard',
    card: 'U dnevnik idu čas, odsutni učenici i sumativne ocene; formativno praćenje ide u pedagošku dokumentaciju nastavnika, a merenja u Zdravitas.',
    short: 'Dnevnik: čas, izostanci, ocene; praćenje u pedagoškoj dokumentaciji',
    since: 'školska 2022/23.',
    now: '**Dnevnik je zvanična evidencija škole.** Vodi se za svako odeljenje i svaku školsku godinu, u štampanom i/ili elektronskom obliku. Gotovo sve škole danas rade u **esDnevniku**. Pravila su ista za papirni i elektronski dnevnik; u srednjoj školi isti sadržaj se zove knjiga evidencije o obrazovno-vaspitnom radu.\n\nNastavnik fizičkog i zdravstvenog vaspitanja u dnevnik upisuje:\n\n- **održani čas** (dnevnik rada);\n- **odsutne učenike** (izostanci su deo evidencije o učeniku);\n- **ocene** koje ulaze u zaključnu ocenu. Ocena sa usmene provere upisuje se po pravilu odmah, a sa pismene najkasnije za **8 radnih dana**.\n\nU **pedagošku dokumentaciju nastavnika** (u svesci, tabeli ili aplikaciji) idu **formativno praćenje** (napredak, angažovanje, preporuke), rezultat **inicijalnog procenjivanja** (ne ocenjuje se) i ocene sa provera kraćih od 15 minuta. Pravilnik o ocenjivanju propisuje šta ova dokumentacija sadrži, a ne kako izgleda. Koristi se kad roditelj uloži prigovor na ocenu i pri vrednovanju rada škole.\n\nU osnovnoj školi učenik mora da ima **najmanje 4 ocene u polugodištu** (predmet ima više od jednog časa nedeljno), a zaključna ocena ne može da bude veća od najveće ocene upisane u dnevnik.\n\n**Merenja telesnog i motoričkog statusa** sa časova FZV ne upisuju se u dnevnik. Unose se u Zdravitas, odakle idu u registar učenika u JISP-u (ZOSOV čl. 177). Nastavnik vidi podatke samo za svoje učenike.\n\nPogrešan upis u elektronskom dnevniku ispravlja se elektronski, a škola o ispravci čuva **trajni zapis**. Ništa ne nestaje bez traga.',
    regulations: [
      'evidencija-os-2022',
      'evidencija-ss-2022',
      'ocenjivanje-os-2024',
      'ocenjivanje-ss-2024',
      'zoov',
      'zsov',
      'zosov',
      'poverenik-zdravitas-2024',
      'zzpl',
    ],
    upcoming: [],
    myths: [
      {
        myth: 'Svaka ocena, i ona sa kratke provere, mora da se upiše u eDnevnik.',
        truth: 'U osnovnoj školi ocena sa provere kraće od 15 minuta **ne upisuje se u dnevnik**. Beleži se u pedagoškoj dokumentaciji i može da bude deo ocene dobijene na drugi način (Pravilnik o ocenjivanju, čl. 13).',
      },
      {
        myth: 'Formativno praćenje mora da se vodi u dnevniku.',
        truth: 'Formativne ocene se **po pravilu beleže u pedagoškoj dokumentaciji nastavnika**, elektronski ili na papiru. U dnevnik idu sumativne ocene (Pravilnik o ocenjivanju u OŠ, čl. 3).',
      },
      {
        myth: 'Rezultat inicijalnog testa na početku godine je prva ocena.',
        truth: 'Inicijalno procenjivanje **se ne ocenjuje**. Rezultat ide u pedagošku dokumentaciju i služi za planiranje rada; učenik i roditelj dobijaju povratnu informaciju (čl. 10).',
      },
      {
        myth: 'Pogrešno upisan čas ili ocena u eDnevniku samo se obriše.',
        truth: 'Ispravka u elektronskom dnevniku radi se elektronski, a škola o njoj pravi **trajni elektronski zapis**. Na papiru se pogrešan upis precrtava tako da ostane čitljiv, a ispravka se potpisuje i overava pečatom.',
      },
    ],
    previous: [
      {
        period: '1. 9. 2018 – 6. 9. 2022. (osnovna škola)',
        text: 'Prethodni pravilnik za osnovnu školu. Dnevnik se već tada vodio **u štampanom i/ili elektronskom obliku**, a roditelj je mogao da dobije elektronski pristup ocenama. Neki njegovi obrasci ostali su u upotrebi za generacije koje su po njima počele školovanje.',
        regulation: 'evidencija-os-2018',
      },
      {
        period: '1. 9. 2019 – 7. 9. 2022. (srednja škola)',
        text: 'Prethodni pravilnik o evidenciji u srednjoj školi: knjiga evidencije o obrazovno-vaspitnom radu u štampanom i/ili elektronskom obliku, kao i danas.',
        regulation: 'evidencija-ss-2019',
      },
      {
        period: '2006/07 – 2017/18. (osnovna škola)',
        text: 'Pravilnik iz 2006. sa obrascima dnevnika u obliku knjige. Po njemu su škole radile u vreme papirnog dnevnika i na početku pilot-projekta eDnevnik.',
        regulation: 'evidencija-os-2006',
      },
    ],
    story: 'Dugo je dnevnik bio **knjiga sa tvrdim koricama** u zbornici: nastavnik je posle časa upisivao temu i odsutne učenike, a ocene u rubriku predmeta. Grešku je mogao samo da precrta, potpiše i overi pečatom.\n\nMinistarstvo je od školske **2017/18.** pokrenulo pilot-projekat **eDnevnik** u školama koje su imale opremu. Pravilnik za osnovnu školu iz 2018. i za srednju iz 2019. predvideli su vođenje dnevnika u **štampanom i/ili elektronskom obliku** i elektronski pristup roditelja ocenama. Od tada je papirni dnevnik ostao rezerva, a esDnevnik svakodnevni alat.\n\nPravilnici iz septembra 2022. važe i danas. Sadržaj dnevnika se nije bitno menjao, ali se promenilo ocenjivanje: pravilnik iz 2024. odvaja **formativno praćenje** (pedagoška dokumentacija nastavnika) od **sumativnih ocena** (dnevnik). Merenja telesnog i motoričkog statusa iz nastave FZV po zakonu idu u registar učenika u JISP-u, preko Zdravitasa, a ne u dnevnik.',
    timeline: [
      {
        date: '2026.',
        text: 'Izmena pravilnika za osnovnu školu („Sl. glasnik RS” 49/2026): menja samo veličinu dvojezičnih isprava. Rad nastavnika u dnevniku ostaje isti.',
        regulations: ['evidencija-os-2022'],
      },
      {
        date: '2024. (oktobar)',
        text: 'Poverenik: obrada podataka u Zdravitasu je zakonita bez pristanka; nastavnik FZV vidi samo svoje učenike.',
        regulations: ['poverenik-zdravitas-2024', 'zosov'],
      },
      {
        date: '2024.',
        text: 'Novi pravilnici o ocenjivanju: formativne ocene po pravilu u pedagoškoj dokumentaciji, sumativne u dnevniku.',
        regulations: ['ocenjivanje-os-2024', 'ocenjivanje-ss-2024'],
      },
      {
        date: '2022/23. (7. i 8. 9. 2022)',
        text: 'Novi pravilnici o evidenciji za osnovnu i srednju školu („Sl. glasnik RS” 102/2022), koji važe i danas.',
        regulations: ['evidencija-os-2022', 'evidencija-ss-2022'],
      },
      {
        date: '2019/20.',
        text: 'Pravilnik o evidenciji u srednjoj školi: knjiga evidencije u štampanom i/ili elektronskom obliku.',
        regulations: ['evidencija-ss-2019'],
      },
      {
        date: '2018/19.',
        text: 'Novi pravilnik za osnovnu školu (od 1. 9. 2018): dnevnik u štampanom i/ili elektronskom obliku, elektronski pristup roditelja.',
        regulations: ['evidencija-os-2018'],
      },
      {
        date: '2017/18.',
        text: 'Pilot-projekat Ministarstva: eDnevnik u školama koje imaju opremu.',
        regulations: [],
      },
      {
        date: '2006/07.',
        text: 'Pravilnik o evidenciji u osnovnoj školi sa obrascima dnevnika u obliku knjige.',
        regulations: ['evidencija-os-2006'],
      },
    ],
    links: [
      {
        label: 'Pitanja kolega',
        route: '/pitanja',
      },
    ],
    checkedAt: '2026-12-02',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
  {
    slug: 'testiranje',
    title: 'Praćenje i testiranje fizičkih sposobnosti učenika',
    cardTitle: 'Testiranje i Zdravitas',
    accent: 'sky',
    icon: 'clipboard',
    card: 'Fizički razvoj i motoričke sposobnosti mere se na početku i na kraju godine po nacionalnoj bateriji testova; rezultati idu u Zdravitas i nisu osnov za ocenu.',
    short: 'Merenje na početku i kraju godine; rezultat nije ocena',
    change: '2027/28.',
    since: 'školska 2018/19.',
    now: 'Praćenje fizičkog razvoja i motoričkih sposobnosti je **deo programa** Fizičkog i zdravstvenog vaspitanja, ne dodatak po izboru. Program kaže da se sprovodi **na početku i na kraju školske godine**, po **nacionalnoj bateriji testova** iz Priručnika za praćenje fizičkog razvoja i razvoja motoričkih sposobnosti (ZVKOV 2016; za srednju školu ZUOV 2019).\n\n- **1. i 2. razred:** prate se samo visina i masa tela.\n- **Od 3. razreda do kraja srednje škole:** visina, masa i indeks telesne mase i šest testova: trčanje na 20 m sa progresivnim povećanjem brzine, pretklon u sedu, ležanje–sed za 30 sekundi, skok udalj, izdržaj u zgibu i čunasto trčanje 4 × 10 m.\n- **Koliko časova:** u 5. razredu tema „Testiranje i merenje” ima okvirno 6–8 časova (testira se i na časovima obaveznih fizičkih aktivnosti), u 7. i 8. razredu 5, a u gimnaziji do 6 časova godišnje.\n\nRezultati se beleže u **radni karton** učenika i unose u **Zdravitas**, portal Ministarstva prosvete. Po zakonu (ZOSOV čl. 177 st. 1 tač. 3a) podaci o telesnom i motoričkom statusu iz nastave FZV ulaze u registar učenika (JISP), pa za unos **nije potreban pristanak roditelja**.\n\n**Rezultat testa nije ocena.** Ministarstvo i priručnik kažu da se učenici ne ocenjuju na osnovu rezultata i da se rezultati ne koriste za poređenje ni selekciju. Ocena iz FZV polazi od sposobnosti, spretnosti i umešnosti, a kod učenika bez posebnih sposobnosti od napretka i angažovanja (Pravilnik o ocenjivanju, čl. 5).',
    regulations: [
      'program-5-6-2018',
      'program-7-2019',
      'program-8-2019',
      'program-3-2019',
      'program-4-2019',
      'gimnazija-2020',
      'zosov',
      'poverenik-zdravitas-2024',
      'mp-dopis-zdravitas-2024',
      'ocenjivanje-os-2024',
      'zzpl',
    ],
    upcoming: [
      {
        from: '2027/28.',
        text: 'Nov program za **5. razred**: tema „Testiranje i merenje” ima **8 časova**, a program izričito kaže da se podaci **unose na nacionalnu platformu** za praćenje fizičkog razvoja.',
        regulation: 'program-5-6-izmene-2026',
      },
      {
        from: '2027/28.',
        text: 'Nov program za **1. razred**: testiranje na početku i na kraju godine; u 1. i 2. razredu mere se **visina i masa**, a dodatne testove (npr. trčanje 30 m, skok udalj, flamingo test) nastavnik bira ako mu trebaju.',
        regulation: 'program-1-2026',
      },
    ],
    myths: [
      {
        myth: 'Testiranje je dobrovoljno – nastavnik sam odlučuje da li će meriti učenike.',
        truth: 'Praćenje fizičkog razvoja i motoričkih sposobnosti je u programu FZV i sprovodi se **na početku i na kraju školske godine**. Nastavnik planira kada i u koliko časova, ali ne bira da li će ga biti.',
      },
      {
        myth: 'Na osnovu rezultata testa (tablica normi) daje se ocena.',
        truth: 'Ne. Ministarstvo i priručnik kažu da se učenici **ne ocenjuju na osnovu rezultata** testova i da se rezultati ne koriste za poređenje. Ni inicijalno procenjivanje na početku godine se ne ocenjuje (Pravilnik o ocenjivanju, čl. 10). Ocena polazi od ishoda, napretka i angažovanja.',
      },
      {
        myth: 'Za unos rezultata u Zdravitas potrebna je saglasnost roditelja.',
        truth: 'Poverenik je 2024. utvrdio da je osnov zakon (ZOSOV čl. 177) i da **pristanak nije potreban**. Prijavu popunjava samo roditelj koji želi da sam vidi izveštaj na portalu; ukidanje tog naloga ne briše evidenciju.',
      },
      {
        myth: 'Rezultate u Zdravitasu vidi svako u školi, a tu su i podaci o zdravlju.',
        truth: 'Pristup imaju direktor i lice koje on ovlasti, odeljenjski starešina, učitelj i **nastavnik FZV samo za svoje učenike**; roditelj vidi samo izveštaj za svoje dete. **Podaci o zdravlju se ne unose.**',
      },
    ],
    previous: [
      {
        period: '2007/08 – 2017/18. (5. razred)',
        text: 'Program fizičkog vaspitanja: motoričke sposobnosti (koordinacija, snaga, gipkost, izdržljivost) **mere se testovima**, a merne instrumente određuje posebno uputstvo; stručni aktiv može da doda i svoje testove. Nije bilo državnog portala, a rezultati su ostajali u kartonu kod nastavnika.',
        regulation: 'plan-5-8-2007',
      },
    ],
    story: 'Jedini organizovan sistem praćenja fizičkih sposobnosti učenika postojao je u **Beogradu od sedamdesetih do devedesetih godina**. Posle toga nastavnici nisu bili obavezni da kontinuirano prate učenike; mnogi su i dalje merili po starim beogradskim normama i na osnovu njih **ocenjivali i poredili** učenike. Stari program iz 2007. predviđao je merenje motoričkih sposobnosti testovima po posebnom uputstvu, ali zajedničkog sistema za celu zemlju nije bilo.\n\nReforma je donela **nacionalnu bateriju testova** (priručnik ZVKOV iz 2016) sa referentnim vrednostima koje pokazuju da li je rezultat dobar za zdravlje, a ne ko je bolji u razredu. Programi sa ishodima su je uveli po razredima, u 5. razredu od 2018/19: učenik treba da **uporedi svoje rezultate sa vrednostima za svoj uzrast i vidi sopstveni napredak**. Svrha je povratna informacija i savet učeniku, ne rang-lista ni ocena.\n\nOd 2024. rezultati se ne vode samo na papiru nego i u **Zdravitasu**. Poverenik je u oktobru 2024. utvrdio da je obrada zakonita i da pristanak nije potreban; podatke o zdravlju portal ne obrađuje. Sindikati su tada pozvali kolege da portal ne koriste, a Ministarstvo je tu odluku ocenilo kao neprihvatljivu. Novi program za 5. razred (od 2027/28) prvi put izričito kaže da se podaci **unose na nacionalnu platformu**.',
    timeline: [
      {
        date: '2027/28.',
        text: 'Novi programi za 1. i 5. razred: u 5. razredu 8 časova testiranja i unos na nacionalnu platformu; u 1. i 2. razredu visina i masa.',
        regulations: ['program-5-6-izmene-2026', 'program-1-2026'],
      },
      {
        date: '2024. (novembar)',
        text: 'Ministarstvo produžava rok za unos testiranja u Zdravitas do 22. novembra i dopisom poručuje da se učenici ne ocenjuju na osnovu rezultata.',
        regulations: ['mp-dopis-zdravitas-2024'],
      },
      {
        date: '2024. (oktobar)',
        text: 'Poverenik: obrada podataka u Zdravitasu je zakonita, pristanak nije potreban, podaci o zdravlju se ne obrađuju.',
        regulations: ['poverenik-zdravitas-2024', 'zosov', 'zzpl'],
      },
      {
        date: '2021/22.',
        text: 'Nacionalna baterija testova u programima 4. i 8. razreda.',
        regulations: ['program-4-2019', 'program-8-2019'],
      },
      {
        date: '2020/21.',
        text: 'Nacionalna baterija testova u programima 3. i 7. razreda i gimnazije.',
        regulations: ['program-3-2019', 'program-7-2019', 'gimnazija-2020'],
      },
      {
        date: '2018/19.',
        text: '5. razred: tema „Testiranje i merenje” (6–8 časova) po priručniku ZVKOV iz 2016; testiranje na početku i na kraju godine.',
        regulations: ['program-5-6-2018'],
      },
      {
        date: '2007/08.',
        text: 'Stari program za 5. razred: merenje motoričkih sposobnosti testovima po posebnom uputstvu.',
        regulations: ['plan-5-8-2007'],
      },
    ],
    links: [
      {
        label: 'Ishodi po razredima',
        route: '/ishodi',
      },
    ],
    checkedAt: '2026-12-02',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
  {
    slug: 'bezbednost',
    title: 'Bezbednost učenika na času fizičkog i zdravstvenog vaspitanja',
    cardTitle: 'Bezbednost na času',
    accent: 'rose',
    icon: 'alert-triangle',
    card: 'Svaka škola ima akt o merama bezbednosti (po Uputstvu iz 2022), koji mora da uredi i rad na spravama u sali i prvu pomoć. Nesprovođenje mera je teža povreda radne obaveze.',
    short: 'Akt škole o bezbednosti; nesprovođenje mera je teža povreda',
    since: 'jun 2022.',
    now: 'Svaka škola mora da ima **akt o merama, načinu i postupku zaštite i bezbednosti učenika** (ZOSOV čl. 108). Piše ga po **Uputstvu ministra iz 2022**, u saradnji sa lokalnom samoupravom, uz učešće saveta roditelja i mišljenje učeničkog parlamenta. Škola mora sa merama da upozna učenike, roditelje i **sve zaposlene** – tražite taj akt od direktora ili sekretara i pročitajte ga.\n\nZa čas FZV u aktu mora da piše:\n\n- **Procena rizika:** pre izrade akta škola proverava i stanje **fiskulturne sale, opreme i sportskih terena**.\n- **Redovni obilasci:** ko svakodnevno obilazi salu i dvorište, posebno igrališta, terene i sprave koje koriste i građani.\n- **Rad na spravama u sali** i nastava napolju kad je pretoplo ili previše hladno.\n- **Povreda:** gde je komplet prve pomoći i ko ga dopunjuje, telefoni hitne pomoći, i **ko zove hitnu pomoć i obaveštava roditelja** kad se učenik povredi.\n- **Kvarovi:** ko prijavljuje kvar ili oštećenje opreme.\n- **Takmičenja i aktivnosti van škole:** posebna pravila; prevoz na republičko takmičenje po pravilu ne u kasnim noćnim ili ranim jutarnjim satima.\n\n**Sprave:** po normativu za osnovnu školu sve sprave za FZV treba da imaju najmanje **EN standard**, a rekviziti od gume ili PVC-a sertifikat da su bezbedni. Radijatori u sali treba da budu zaštićeni (najbolje ripstolima), a prozori sale da imaju zaštitnu mrežu.\n\n**Odgovornost:** nesprovođenje mera bezbednosti učenika je **teža povreda radne obaveze** (ZOSOV čl. 164 tač. 9): novčana kazna ili udaljenje sa rada do tri meseca, a prestanak radnog odnosa ako je učinjena namerno ili svesnim nehatom (čl. 166). Za štetu koju zaposleni napravi u radu odgovara škola kao poslodavac; od zaposlenog može da traži da vrati isplaćeno samo ako je štetu prouzrokovao namerno ili krajnjom nepažnjom (ZOO čl. 170–171). Za štetu koju učenik pod nadzorom škole nanese drugome odgovara škola, osim ako dokaže da je nadzor vršila kako treba (ZOO čl. 167).\n\n**Tuča ili nasilje na času:** po protokolu iz 2024. svaki zaposleni, a naročito **najbliži prisutni**, mora odlučno da prekine nasilje, razdvoji i smiri učenike, a ako proceni da ne može sam – odmah traži pomoć. Odmah zatim se obaveštavaju roditelji i, po potrebi, pruža prva pomoć.',
    regulations: ['uputstvo-bezbednost-2022', 'zosov', 'normativ-os-2019', 'protokol-nasilje-2024', 'zoo'],
    upcoming: [],
    myths: [
      {
        myth: 'Ako se učenik povredi na času, odštetu lično plaća nastavnik.',
        truth: 'Za štetu koju zaposleni napravi u radu ili u vezi sa radom **odgovara škola** kao poslodavac (ZOO čl. 170–171). Od nastavnika škola može da traži da vrati isplaćeno samo ako je štetu napravio **namerno ili krajnjom nepažnjom**. Disciplinska odgovornost je posebna stvar: nesprovođenje mera bezbednosti je teža povreda radne obaveze.',
      },
      {
        myth: 'Akt o bezbednosti je papir koji piše sekretar i nastavnika se ne tiče.',
        truth: 'Po Uputstvu iz 2022. akt mora da ima pravila i za **rad na spravama u fiskulturnoj sali**, prvu pomoć i nastavu napolju, a škola mora sa njim da upozna sve zaposlene. Ko ne sprovodi te mere, čini **težu povredu radne obaveze** (ZOSOV čl. 164 tač. 9).',
      },
      {
        myth: 'Tuču na času rešava razredni starešina; nastavnik fizičkog samo javi.',
        truth: 'Po protokolu iz 2024. zaustavljanje nasilja je **obaveza svih zaposlenih**, a naročito najbližeg prisutnog: odlučno prekinuti, razdvojiti i smiriti učenike, a kad sukob deluje opasno – odmah tražiti pomoć. Posle toga se odmah obaveštavaju roditelji.',
      },
      {
        myth: 'Za sprave u sali ne postoji nikakav propisan standard.',
        truth: 'Normativ za osnovnu školu iz 2019. kaže da sve sprave za FZV, radi bezbednosti dece, treba da imaju **najmanje EN standard**, a rekviziti od gume ili PVC-a sertifikat da su bezbedni za upotrebu.',
      },
    ],
    previous: [
      {
        period: '2019 – februar 2024.',
        text: 'Prethodni **protokol o nasilju** („Sl. glasnik RS” 46/2019, izmene 104/2020). Prestao je da važi kad je stupio na snagu protokol iz 2024.',
        regulation: 'protokol-nasilje-2019',
      },
      {
        period: '2010 – 2019.',
        text: 'Prvi **Pravilnik o protokolu postupanja u ustanovi u odgovoru na nasilje** („Sl. glasnik RS” 30/2010).',
        regulation: 'protokol-nasilje-2010',
      },
    ],
    story: 'Bezbednost na času ne uređuje jedan „pravilnik za fizičko”, nego više propisa koji se dopunjuju. **Zakon** kaže da škola mora da ima akt o bezbednosti i da je nesprovođenje mera teža povreda radne obaveze. **Uputstvo** kaže šta u tom aktu mora da piše. **Normativ** kaže kakvi treba da budu sala i sprave. **Zakon o obligacionim odnosima** kaže ko plaća štetu.\n\nUputstvo ministra doneto je 2022. („Sl. glasnik RS” 67/2022). Od tada škole akt pišu po istom redu: najpre procena rizika (i stanje sale, opreme i terena), pa mere – dežurstva, obilasci, rad na spravama, prva pomoć, prijava kvarova, aktivnosti van škole.\n\nNormativi prostora i opreme za osnovnu školu iz 1990. („Prosvetni glasnik” 4/90) zamenjeni su 2019. novim pravilnikom („Prosvetni glasnik” 5/2019, izmene 16/2020), koji za sprave traži najmanje EN standard.\n\nProtokol o nasilju menjan je tri puta: 2010, 2019 (izmene 2020) i 2024. Važeći protokol jasno kaže da nasilje mora da prekine **najbliži prisutni zaposleni** – na času fizičkog to je najčešće sam nastavnik.',
    timeline: [
      {
        date: '2024, februar',
        text: 'Nov protokol o nasilju („Sl. glasnik RS” 11/2024) zamenjuje protokol iz 2019.',
        regulations: ['protokol-nasilje-2024'],
      },
      {
        date: '2022, jun',
        text: 'Uputstvo za izradu akta o merama bezbednosti („Sl. glasnik RS” 67/2022): procena rizika i spisak mera, i za fiskulturnu salu i sprave.',
        regulations: ['uputstvo-bezbednost-2022', 'zosov'],
      },
      {
        date: '2020.',
        text: 'Izmene protokola o nasilju (104/2020) i normativa za osnovnu školu („Prosvetni glasnik” 16/2020).',
        regulations: ['protokol-nasilje-2019', 'normativ-os-2019'],
      },
      {
        date: '2019.',
        text: 'Nov normativ prostora i opreme za osnovnu školu (sprave najmanje EN standard) umesto normativa iz 1990; nov protokol o nasilju umesto protokola iz 2010.',
        regulations: ['normativ-os-2019', 'protokol-nasilje-2019'],
      },
      {
        date: '2017.',
        text: 'Nov Zakon o osnovama sistema obrazovanja i vaspitanja („Sl. glasnik RS” 88/2017), koji sa izmenama važi i danas.',
        regulations: ['zosov'],
      },
      {
        date: '2010.',
        text: 'Prvi protokol postupanja u ustanovi u odgovoru na nasilje („Sl. glasnik RS” 30/2010).',
        regulations: ['protokol-nasilje-2010'],
      },
    ],
    links: [
      {
        label: 'Svi propisi',
        route: '/propisi',
      },
      {
        label: 'Pitanja i odgovori',
        route: '/pitanja',
      },
    ],
    checkedAt: '2026-12-02',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
  {
    slug: 'strucno-usavrsavanje',
    title: 'Stalno stručno usavršavanje i zvanja',
    cardTitle: 'Stručno usavršavanje',
    accent: 'orange',
    icon: 'star',
    card: 'Svake školske godine: najmanje 44 sata usavršavanja u školi, bar jedan odobren program i bar jedan stručni skup. Petogodišnji zbir bodova ne važi od novembra 2021.',
    short: 'Godišnje: 44 sata u školi + 1 program + 1 skup',
    since: '20. novembar 2021.',
    now: 'Stručno usavršavanje je **obavezno** za svakog nastavnika, i sa licencom i bez nje (ZOSOV, čl. 151). Šta tačno treba uraditi propisuje pravilnik iz 2021. Obaveza je **godišnja** – svake školske godine, u okviru punog radnog vremena:\n\n- **najmanje 44 sata usavršavanja u školi** (ugledni i otvoreni časovi i njihova analiza, prikaz seminara ili knjige na stručnom veću, projekti, istraživanja, mentorstvo pripravniku i studentima);\n- **najmanje jedan odobren program** stručnog usavršavanja (seminar iz Kataloga ZUOV-a ili program koji donese ministar);\n- **najmanje jedan odobren stručni skup** (kongres, konferencija, savetovanje).\n\nSat programa vredi jedan bod. Za odobreno usavršavanje van škole imate pravo na **do tri radna dana** plaćenog odsustva godišnje. Važeći Katalog programa ZUOV-a obuhvata školske 2025/26, 2026/27. i 2027/28. godinu.\n\n**Lični plan profesionalnog razvoja** pravite na osnovu samoprocene svojih kompetencija; od ličnih planova nastaje plan usavršavanja škole, koji je deo godišnjeg plana rada i koji donosi školski odbor. **Portfolio** (mapa profesionalnog razvoja) je vaša zbirka: plan, primeri iz prakse, izveštaji i uverenja. Pokazujete ga direktoru, stručnom saradniku ili prosvetnom savetniku kad zatraže. Škola vodi evidenciju o vašem usavršavanju i čuva je u vašem dosijeu.\n\n**Zvanja** su dobrovoljna i donose veću platu: **pedagoški savetnik** (bar 8 godina rada u ustanovi), **samostalni pedagoški savetnik** (bar 10 godina i 2 u prethodnom zvanju), **viši** (bar 12 godina i 2 u prethodnom zvanju) i **visoki pedagoški savetnik** (bar 15 godina i 3 u prethodnom zvanju). Za svako zvanje potrebni su licenca, strani jezik i rad na računaru; za viša zvanja i rad kao realizator ili autor odobrenih programa. Zvanja može imati najviše **25% zaposlenih** u školi.',
    regulations: ['zosov', 'strucno-usavrsavanje-2021', 'standardi-kompetencija'],
    upcoming: [
      {
        from: 'nacrt (nije usvojen)',
        text: 'Nacrt izmena ZOSOV-a iz avgusta 2026. predviđa da **portfolio postane dobrovoljan**. Ovo je samo nacrt sa javne rasprave; dok zakon ne bude usvojen i objavljen, portfolio se vodi kao i do sada.',
        regulation: 'zosov-nacrt-2026',
      },
    ],
    myths: [
      {
        myth: 'Za pet godina treba skupiti 100 (ili 120) bodova.',
        truth: 'Petogodišnji zbir bodova važio je po pravilnicima iz 2015. i 2017. (100 bodova, od toga bar 80 iz odobrenih programa). Od **20. novembra 2021.** obaveza je **godišnja**: 44 sata u školi, bar jedan program i bar jedan stručni skup.',
      },
      {
        myth: 'Licenca se obnavlja svakih nekoliko godina, pa bez seminara ističe.',
        truth: 'Licenca nema rok i ne obnavlja se. Ali ako prosvetni savetnik utvrdi da se nastavnik **nije usavršavao bez opravdanog razloga**, licenca može da se **suspenduje** najduže šest meseci; suspenzija se ukida kad nastavnik dostavi dokaze o usavršavanju (ZOSOV, čl. 149).',
      },
      {
        myth: 'Usavršavanje se računa samo kroz seminare.',
        truth: 'Najveći deo obaveze – **44 sata godišnje** – ostvaruje se **u školi**: ugledni i otvoreni časovi, prikazi seminara i knjiga, projekti, mentorstvo. Van škole je obavezan bar jedan program i bar jedan stručni skup.',
      },
      {
        myth: 'Zvanje pedagoškog savetnika dobija se automatski posle određenog broja godina staža.',
        truth: 'Zvanje se **stiče na zahtev**, uz propisane uslove (staž, licenca, rezultati rada, strani jezik, računar) i postupak u kome učestvuje prosvetni savetnik. Staž je samo jedan od uslova, a broj zvanja u školi je ograničen.',
      },
    ],
    previous: [
      {
        period: '2017 – 19. 11. 2021.',
        text: 'Usavršavanje i zvanja u jednom pravilniku. **64 sata godišnje** (44 u školi i 20 van škole, uz plaćeno odsustvo) i **najmanje 100 bodova u pet godina**, od toga bar 80 iz odobrenih programa. Škola je na kraju godine izdavala potvrdu o bodovima u petogodišnjem periodu.',
        regulation: 'strucno-usavrsavanje-2017',
      },
      {
        period: '2015 – 2017.',
        text: 'Poseban pravilnik samo za usavršavanje: isto **64 sata godišnje** i **100 bodova u pet godina** (bar 80 iz programa). Kolegama zaposlenim posle 1. jula 2004, a pre septembra 2013, ostala je obaveza od **120 bodova** za njihov petogodišnji period.',
        regulation: 'strucno-usavrsavanje-2015',
      },
      {
        period: '28. 9. 2013 – 2015. (usavršavanje), do 2017. (zvanja)',
        text: 'Pravilnik o stalnom stručnom usavršavanju i sticanju zvanja. Deo o usavršavanju zamenjen je 2015, a deo o zvanjima 2017.',
        regulation: 'strucno-usavrsavanje-2013',
      },
    ],
    story: 'Dugo je usavršavanje značilo **skupljanje bodova**: nastavnik je u petogodišnjem periodu morao da sakupi propisan broj bodova, najviše sa akreditovanih seminara. Pravilnici iz 2015. i 2017. tražili su 100 bodova u pet godina, od toga bar 80 iz odobrenih programa, uz 64 sata usavršavanja godišnje. Za kolege koje su počele da rade između 2004. i 2013. zadržano je 120 bodova.\n\nPravilnik iz novembra 2021. promenio je logiku: **nema više petogodišnjeg zbira**, obaveza se gleda **svake školske godine**. Težište je na učenju u sopstvenoj školi (44 sata: ugledni časovi, razmena sa kolegama, projekti), a van škole je dovoljan bar jedan odobren program i bar jedan stručni skup. Bodovi i dalje postoje (sat programa = bod), ali više nisu cilj sami po sebi.\n\nZvanja (od pedagoškog do visokog pedagoškog savetnika) postoje od 2013. i do danas se stiču postepeno, uz staž, licencu i rezultate rada. Nacrt izmena ZOSOV-a iz avgusta 2026. predlaže da portfolio postane dobrovoljan, ali to još nije zakon.',
    timeline: [
      {
        date: '2026. (avgust)',
        text: 'Nacrt izmena ZOSOV-a: portfolio bi postao dobrovoljan. Javna rasprava 3–23. 8. 2026; nije usvojen.',
        regulations: ['zosov-nacrt-2026'],
      },
      {
        date: '2025/26 – 2027/28.',
        text: 'Važi Katalog programa stručnog usavršavanja ZUOV-a za tri školske godine.',
        regulations: ['strucno-usavrsavanje-2021'],
      },
      {
        date: '2021. (20. novembar)',
        text: 'Nov pravilnik: godišnja obaveza (44 sata u školi, 1 program, 1 stručni skup) umesto 100 bodova u pet godina.',
        regulations: ['strucno-usavrsavanje-2021'],
      },
      {
        date: '2017.',
        text: 'Usavršavanje i zvanja ponovo u jednom pravilniku: 64 sata godišnje, 100 bodova u pet godina. Novi ZOSOV (čl. 151) potvrđuje obavezu usavršavanja i četiri zvanja.',
        regulations: ['strucno-usavrsavanje-2017', 'zosov'],
      },
      {
        date: '2015.',
        text: 'Poseban pravilnik o usavršavanju: 64 sata godišnje, 100 bodova u pet godina (bar 80 iz programa).',
        regulations: ['strucno-usavrsavanje-2015'],
      },
      {
        date: '2013. (28. septembar)',
        text: 'Pravilnik o stalnom stručnom usavršavanju i sticanju zvanja.',
        regulations: ['strucno-usavrsavanje-2013'],
      },
    ],
    links: [
      {
        label: 'Seminari i stručni skupovi',
        route: '/seminari',
      },
    ],
    checkedAt: '2026-12-02',
    reviewedBy: 'Uredništvo Fiskulture',
    aiAssisted: true,
  },
];

export function findRuleTopic(slug: string): RuleTopic | undefined {
  return RULE_TOPICS.find((topic) => topic.slug === slug);
}

export function reviewDue(checkedAt: string, today: Date = new Date()): boolean {
  const checked = new Date(`${checkedAt}T00:00:00`);
  const limit = new Date(checked);
  limit.setMonth(limit.getMonth() + REVIEW_MONTHS);
  const schoolYearStart = new Date(today.getFullYear(), 8, 1);
  const beforeSchoolYear = today.getMonth() >= 6 && today < schoolYearStart && checked < new Date(today.getFullYear(), 5, 1);
  return today >= limit || beforeSchoolYear;
}
