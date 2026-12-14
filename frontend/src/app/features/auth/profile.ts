import { ChangeDetectionStrategy, Component, computed, inject, PLATFORM_ID, signal } from '@angular/core';
import { PasswordToggle } from '../../shared/password-toggle/password-toggle';
import { isPlatformBrowser } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { TOGGLE_IMPORTS } from '../../../theme/ui/toggle';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../../core/auth/auth.service';
import { FieldLabel } from '../../shared/field-label/field-label';
import { PhotoUpload } from '../../shared/photo-upload/photo-upload';
import { PhoneField } from '../../shared/phone-field/phone-field';
import { formatPhone, isPhoneFilled } from '../../core/phone';
import {
  MEMBER_STATUS_LABELS,
  MEMBER_STATUSES,
  MemberStatus,
  ROLE_LABELS,
  User,
  UserSchool,
} from '../../core/auth/user.model';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { NotificationService } from '../../core/notification.service';
import { THEME_OPTIONS, ThemeService } from '../../core/theme.service';
import { SCRIPT_OPTIONS, ScriptService } from '../../core/script/script.service';
import { SchoolEmailRow } from './school-email-row';
import { DISTRICTS } from '../../content/districts';
import { ConfirmService } from '../../shared/confirm-dialog/confirm-dialog';
import { Icon } from '../../shared/icon/icon';
import { cleanSchools, SchoolsField } from '../../shared/school-field/schools-field';
import { Institution, matchDistrict } from '../community/institution.model';
import { NotificationsDialogService } from '../notifications/notifications-dialog';
import { Subscription } from '../notifications/subscription.model';
import { AskQuestionDialogService } from '../questions/ask-question-dialog';
import { CARD_IMPORTS } from '../../../theme/ui/card';

@Component({
  selector: 'app-profile',
  imports: [PhotoUpload, FieldLabel, PhoneField, CARD_IMPORTS, PasswordToggle, ReactiveFormsModule, RouterLink, BUTTON_IMPORTS, MatButtonToggleModule, TOGGLE_IMPORTS, FORM_FIELD_IMPORTS, MatInputModule, MatSelectModule, Icon, SchoolsField, SchoolEmailRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './profile.scss',
  template: `
    <section class="section">
      <div class="container">
        @if (auth.currentUser(); as user) {
          <div class="profile-head mb-5">
            <div>
              <p class="eyebrow">Moj nalog · {{ roleLabels[user.role] }}</p>
              <h1>{{ user.name }}</h1>
              <p class="muted">{{ user.email }}</p>
            </div>
            <button type="button" mat-stroked-button (click)="auth.logout()">
              <app-icon name="logout" [size]="18" /> Odjavi se
            </button>
          </div>

          <section class="mb-5" aria-labelledby="profile-community">
            <h2 id="profile-community" class="mb-3">Struka</h2>
            <div class="rule-topic-grid">
              <a appCardLink routerLink="/imenik">
                <mat-card class="rule-topic-card" size="sm" tint accent="lime">
                  <span class="tint-icon"><app-icon name="people" [size]="18" /></span>
                  <strong>Imenik</strong>
                  <span class="small">{{
                    user.directory_consent
                      ? 'Ti si u imeniku. Pronađi kolege iz okruga i škole.'
                      : 'Pronađi kolege iz okruga, sa fakulteta i iz škole.'
                  }}</span>
                </mat-card>
              </a>
              <button
                appCardLink
                type="button"
                (click)="openNotifications()"
              >
                <mat-card class="rule-topic-card" size="sm" tint accent="orange">
                  <span class="tint-icon"><app-icon name="mail" [size]="18" /></span>
                  <strong>Moja obaveštenja</strong>
                  <span class="small">{{ subscriptionText() }}</span>
                </mat-card>
              </button>
              <button appCardLink type="button" (click)="askQuestion()">
                <mat-card class="rule-topic-card" size="sm" tint accent="violet">
                  <span class="tint-icon"><app-icon name="help" [size]="18" /></span>
                  <strong>Postavi pitanje</strong>
                  <span class="small">Urednik odgovara uz poziv na propis.</span>
                </mat-card>
              </button>
              @if (auth.isStaff()) {
                <a appCardLink routerLink="/admin">
                  <mat-card class="rule-topic-card" size="sm" tint accent="sky">
                    <span class="tint-icon"><app-icon name="clipboard" [size]="18" /></span>
                    <strong>Admin</strong>
                    <span class="small">Vesti, pitanja, udruženja i članovi.</span>
                  </mat-card>
                </a>
              } @else {
                <a appCardLink routerLink="/pitanja/postavi">
                  <mat-card class="rule-topic-card" size="sm" tint accent="sky">
                    <span class="tint-icon"><app-icon name="checklist" [size]="18" /></span>
                    <strong>Moja pitanja</strong>
                    <span class="small">Šta si pitao i da li je odgovor objavljen.</span>
                  </mat-card>
                </a>
              }
            </div>
          </section>

          <div class="profile-grid">
            <mat-card class="auth-card" size="lg">
              <form class="auth-form" [formGroup]="profileForm" (ngSubmit)="saveProfile()">
                <h2>Podaci</h2>
                @if (auth.currentUser(); as me) {
                  <app-photo-upload class="mb-2" [name]="me.name" [photoUrl]="me.photo_url" [url]="photoUrl" (changed)="auth.storeUser($any($event))" />
                }
                <div class="labeled-field">
                  <app-field-label for="profile-ime-i-prezime" text="Ime i prezime" />
                  <mat-form-field appearance="outline">
                    <input id="profile-ime-i-prezime" matInput formControlName="name" autocomplete="name" />
                  </mat-form-field>
                </div>
                <app-phone-field [value]="phone()" (valueChange)="phone.set($event); profileForm.markAsDirty()" [(touched)]="phoneTouched" />
                <div class="form-row">
                  <div class="labeled-field">
                    <app-field-label for="profile-ja-sam" text="Ja sam" />
                    <mat-form-field appearance="outline">
                      <mat-select id="profile-ja-sam" formControlName="member_status">
                        <mat-option value="">—</mat-option>
                        @for (status of statuses; track status) {
                          <mat-option [value]="status">{{ statusLabels[status] }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                  </div>
                </div>
                <app-schools-field class="mb-4" [value]="schools()" (valueChange)="schools.set($event); profileForm.markAsDirty()" (picked)="pickSchool($event)" />
                <div class="form-row">
                  <div class="labeled-field">
                    <app-field-label for="profile-opstina-grad" text="Opština / grad" />
                    <mat-form-field appearance="outline">
                      <input id="profile-opstina-grad" matInput formControlName="municipality" />
                    </mat-form-field>
                  </div>
                  <div class="labeled-field">
                    <app-field-label for="profile-okrug" text="Okrug" />
                    <mat-form-field appearance="outline">
                      <mat-select id="profile-okrug" formControlName="district">
                        <mat-option value="">—</mat-option>
                        @for (district of districts; track district) {
                          <mat-option [value]="district">{{ district }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                  </div>
                </div>

                @if (auth.isStaff()) {
                  <h3 class="mb-1">Potpis autora</h3>
                  <p class="small muted mb-2">Ide ispod imena na svakom tvom tekstu.</p>
                  <div class="labeled-field">
                    <app-field-label for="profile-zvanje-specijalnost-i-mesto" text="Zvanje, specijalnost i mesto" info="Obavezno pre slanja teksta uredniku." />
                    <mat-form-field subscriptSizing="dynamic" appearance="outline">
                      <input id="profile-zvanje-specijalnost-i-mesto" matInput formControlName="byline" maxlength="160" placeholder="npr. profesor FV, instruktor skijanja, Kopaonik" />
                    </mat-form-field>
                  </div>
                  <div class="labeled-field mb-4">
                    <app-field-label for="profile-kratka-biografija-nije-obavezn" text="Kratka biografija (nije obavezno)" info="Gde radiš, šta si završio i koje licence ili zvanja imaš." />
                    <mat-form-field subscriptSizing="dynamic" appearance="outline">
                      <textarea id="profile-kratka-biografija-nije-obavezn" matInput formControlName="bio" rows="3" maxlength="1000"></textarea>
                    </mat-form-field>
                  </div>
                }

                <h3 class="mb-1">Saglasnosti</h3>
                <p class="small muted mb-2">
                  Svaku možeš da isključiš kad hoćeš. Bez saglasnosti tvoji podaci ostaju samo
                  uredništvu.
                </p>
                <mat-slide-toggle formControlName="directory_consent">
                  Prikaži me u imeniku struke
                  <span class="small muted consent-note"
                    >Ime, status, škola, opština i okrug, vidljivo samo članovima koji su i sami u
                    imeniku. Mejl se ne prikazuje.</span
                  >
                </mat-slide-toggle>
                <mat-slide-toggle formControlName="surveys_consent">
                  Pozivaj me na ankete i inicijative struke
                  <span class="small muted consent-note"
                    >Povremeni mejl kad struka treba da kaže svoje mišljenje.</span
                  >
                </mat-slide-toggle>
                <mat-slide-toggle formControlName="newsletter">
                  Šalji mi pregled novosti
                  <span class="small muted consent-note"
                    >Dva puta mesečno: seminari, takmičenja, vesti iz prosvete i tekstovi kolega, sa linkovima na portal.</span
                  >
                </mat-slide-toggle>
                <mat-slide-toggle formControlName="service_info">
                  Šalji mi servisne informacije
                  <span class="small muted consent-note"
                    >Mejl čim objavimo takmičenje, seminar ili konkurs za vaš nivo škole i okrug, da ništa ne propustite.</span
                  >
                </mat-slide-toggle>
                @if (schoolIds().length) {
                  <div class="mb-3">
                    <h3 class="mb-1">Mejl škole za servisne informacije</h3>
                    <p class="small muted mb-2">
                      Takmičenja i seminari idu i školama, na mejl sekretarijata, za aktiv fizičkog. Ako škola nema mejl kod nas,
                      upišite ga.
                    </p>
                    @for (id of schoolIds(); track id) {
                      <app-school-email-row class="mb-2" [institutionId]="id" />
                    }
                  </div>
                }
                <button type="submit" mat-flat-button [disabled]="busy()">Sačuvaj podatke</button>
              </form>
            </mat-card>

            <div class="profile-side">
              <mat-card class="auth-card" size="lg">
                <h2>Izgled</h2>
                <p class="small muted mb-2">
                  Tema važi na ovom uređaju. „Kao uređaj” prati svetli ili tamni režim telefona i
                  računara.
                </p>
                <mat-button-toggle-group
                  class="theme-toggle"
                  hideSingleSelectionIndicator
                  [value]="theme.choice()"
                  (change)="theme.set($event.value)"
                  aria-label="Tema"
                >
                  @for (option of themeOptions; track option.value) {
                    <mat-button-toggle [value]="option.value">{{ option.label }}</mat-button-toggle>
                  }
                </mat-button-toggle-group>
                <h3 class="mb-1">Pismo</h3>
                <p class="small muted mb-2">
                  Pismo se pamti u profilu i važi na svakom uređaju na kome ste prijavljeni. Menja se i dugmetom u
                  zaglavlju.
                </p>
                <mat-button-toggle-group
                  class="theme-toggle"
                  hideSingleSelectionIndicator
                  [value]="script.script()"
                  (change)="script.set($event.value)"
                  aria-label="Pismo"
                >
                  @for (option of scriptOptions; track option.value) {
                    <mat-button-toggle [value]="option.value"><span translate="no">{{ option.label }}</span></mat-button-toggle>
                  }
                </mat-button-toggle-group>
              </mat-card>

              <mat-card class="auth-card" size="lg">
                <form class="auth-form" [formGroup]="passwordForm" (ngSubmit)="changePassword()">
                  <h2>Promena lozinke</h2>
                  <div class="labeled-field">
                    <app-field-label for="profile-trenutna-lozinka" text="Trenutna lozinka" />
                    <mat-form-field appearance="outline">
                      <input id="profile-trenutna-lozinka" #pw1 matInput type="password" formControlName="current" autocomplete="current-password" />
                      <app-password-toggle matSuffix [input]="pw1" />
                    </mat-form-field>
                  </div>
                  <div class="labeled-field">
                    <app-field-label for="profile-nova-lozinka" text="Nova lozinka" info="Najmanje 8 znakova" />
                    <mat-form-field appearance="outline">
                      <input id="profile-nova-lozinka" #pw2 matInput type="password" formControlName="password" autocomplete="new-password" />
                      <app-password-toggle matSuffix [input]="pw2" />
                    </mat-form-field>
                  </div>
                  <button type="submit" mat-stroked-button [disabled]="busy()">
                    Promeni lozinku
                  </button>
                </form>
              </mat-card>

              <mat-card class="auth-card" size="lg">
                <h2>Nalog i podaci</h2>
                <p class="small muted">
                  Ako si se prijavio na tuđem računaru, odjavi se sa svih uređaja.
                </p>
                <div class="profile-links">
                  <button
                    type="button"
                    mat-stroked-button
                    [disabled]="busy()"
                    (click)="logoutAll()"
                  >
                    Odjavi se sa svih uređaja
                  </button>
                  <button
                    type="button"
                    mat-button
                    theme="tertiary"
                    [disabled]="busy()"
                    (click)="exportData()"
                  >
                    Preuzmi moje podatke
                  </button>
                </div>
                <details class="profile-delete">
                  <summary>Obriši nalog</summary>
                  <form [formGroup]="deleteForm" (ngSubmit)="deleteAccount()">
                    <p class="small">
                      Brišu se nalog, profil i prijava na obaveštenja. Objavljena pitanja ostaju,
                      bez veze sa tobom.
                    </p>
                    <div class="labeled-field">
                      <app-field-label for="profile-lozinka" text="Lozinka" />
                      <mat-form-field appearance="outline">
                        <input id="profile-lozinka" #pw3 matInput type="password" formControlName="password" autocomplete="current-password" />
                        <app-password-toggle matSuffix [input]="pw3" />
                      </mat-form-field>
                    </div>
                    <button type="submit" mat-flat-button theme="danger" [disabled]="busy()">
                      Obriši nalog
                    </button>
                  </form>
                </details>
              </mat-card>
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class Profile {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  readonly #notifications = inject(NotificationService);
  readonly #confirm = inject(ConfirmService);
  readonly #formBuilder = inject(NonNullableFormBuilder);
  readonly #browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #notificationsDialog = inject(NotificationsDialogService);
  readonly #questionDialog = inject(AskQuestionDialogService);

  protected readonly roleLabels = ROLE_LABELS;
  protected readonly themeOptions = THEME_OPTIONS;
  protected readonly script = inject(ScriptService);
  protected readonly scriptOptions = SCRIPT_OPTIONS;
  protected readonly schoolIds = computed(() => (this.auth.currentUser()?.schools ?? []).map((school) => school.institution_id).filter((id): id is number => !!id));
  protected readonly statuses = MEMBER_STATUSES;
  protected readonly statusLabels = MEMBER_STATUS_LABELS;
  protected pickSchool(school: Institution): void {
    const controls = this.profileForm.controls;
    if (!controls.municipality.value && (school.municipality || school.place)) {
      controls.municipality.setValue(school.municipality ?? school.place ?? '');
    }
    const district = matchDistrict(school.district, DISTRICTS);
    if (!controls.district.value && district) {
      controls.district.setValue(district);
    }
  }

  protected readonly districts = DISTRICTS;
  protected readonly busy = signal(false);
  protected readonly schools = signal<UserSchool[]>([]);

  readonly #subscription = httpResource<Subscription>(() =>
    this.#browser && this.auth.isAuthenticated() ? `${API_URL}/me/subscription` : undefined,
  );
  protected readonly subscriptionText = computed(() => {
    const subscription = this.#subscription.hasValue() ? this.#subscription.value() : null;
    if (!subscription) {
      return 'Vesti, seminari i rokovi mejlom.';
    }
    if (!subscription.active) {
      return 'Isključena. Uključi da ti vesti stižu mejlom.';
    }
    const scope =
      subscription.categories.length || subscription.organization_ids.length
        ? 'izabrane vesti'
        : 'sve vesti';
    return subscription.frequency === 'instant'
      ? `Stižu odmah: ${scope}.`
      : `Nedeljni pregled: ${scope}.`;
  });

  protected readonly photoUrl = `${API_URL}/auth/me/photo`;
  protected readonly phone = signal('');
  protected readonly phoneTouched = signal(false);
  protected readonly profileForm = this.#formBuilder.group({
    name: ['', Validators.required],
    member_status: ['' as MemberStatus | ''],
    municipality: [''],
    district: [''],
    byline: [''],
    bio: [''],
    directory_consent: [false],
    surveys_consent: [false],
    newsletter: [true],
    service_info: [true],
  });

  protected readonly passwordForm = this.#formBuilder.group({
    current: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected readonly deleteForm = this.#formBuilder.group({
    password: ['', Validators.required],
  });

  constructor() {
    const user = this.auth.currentUser();
    if (user) {
      this.#fill(user);
    }
    if (this.#browser && user) {
      this.auth
        .reloadUser()
        .subscribe({ next: (fresh) => this.#fill(fresh), error: () => undefined });
    }
  }

  protected openNotifications(): void {
    this.#notificationsDialog
      .open()
      .afterClosed()
      .subscribe(() => this.#subscription.reload());
  }

  protected askQuestion(): void {
    this.#questionDialog.open();
  }

  protected saveProfile(): void {
    this.phoneTouched.set(true);
    if (this.profileForm.invalid || !isPhoneFilled(this.phone())) {
      this.profileForm.markAllAsTouched();
      if (!isPhoneFilled(this.phone())) {
        this.#notifications.show('Upišite broj telefona da biste sačuvali podatke.');
      }
      return;
    }
    const value = this.profileForm.getRawValue();
    this.busy.set(true);
    this.auth
      .updateProfile({
        name: value.name,
        phone: formatPhone(this.phone()) ?? '',
        member_status: value.member_status || null,
        schools: cleanSchools(this.schools()),
        municipality: value.municipality || null,
        district: value.district || null,
        ...(this.auth.isStaff() ? { byline: value.byline.trim() || null, bio: value.bio.trim() || null } : {}),
        directory_consent: value.directory_consent,
        surveys_consent: value.surveys_consent,
        newsletter: value.newsletter,
        service_info: value.service_info,
      })
      .subscribe({
        next: () => {
          this.#notifications.show('Profil je sačuvan.');
          this.busy.set(false);
        },
        error: (error) => {
          this.#notifications.show(apiErrorMessage(error));
          this.busy.set(false);
        },
      });
  }

  protected changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { current, password } = this.passwordForm.getRawValue();
    this.busy.set(true);
    this.auth.changePassword(current, password).subscribe({
      next: (response) => {
        this.#notifications.show(response.message);
        this.auth.clearSession();
      },
      error: (error) => {
        this.#notifications.show(apiErrorMessage(error));
        this.busy.set(false);
      },
    });
  }

  protected logoutAll(): void {
    this.busy.set(true);
    this.auth.logoutAll().subscribe({
      next: (response) => this.#notifications.show(response.message),
      error: (error) => {
        this.#notifications.show(apiErrorMessage(error));
        this.busy.set(false);
      },
    });
  }

  protected exportData(): void {
    this.busy.set(true);
    this.auth.exportData().subscribe({
      next: (data) => {
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = 'fiskultura-moji-podaci.json';
        link.click();
        URL.revokeObjectURL(url);
        this.busy.set(false);
      },
      error: (error) => {
        this.#notifications.show(apiErrorMessage(error));
        this.busy.set(false);
      },
    });
  }

  protected deleteAccount(): void {
    if (this.deleteForm.invalid) {
      this.deleteForm.markAllAsTouched();
      return;
    }
    this.#confirm
      .confirm({
        title: 'Brisanje naloga',
        message: 'Nalog i podaci se brišu trajno i ne mogu da se vrate.',
        confirmLabel: 'Obriši nalog',
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }
        this.busy.set(true);
        this.auth.deleteAccount(this.deleteForm.getRawValue().password).subscribe({
          next: (response) => this.#notifications.show(response.message),
          error: (error) => {
            this.#notifications.show(apiErrorMessage(error));
            this.busy.set(false);
          },
        });
      });
  }

  #fill(user: User): void {
    this.schools.set(user.schools ?? []);
    this.phone.set(user.phone ?? '');
    this.profileForm.setValue({
      name: user.name,
      member_status: user.member_status ?? '',
      municipality: user.municipality ?? '',
      district: user.district ?? '',
      byline: user.byline ?? '',
      bio: user.bio ?? '',
      directory_consent: !!user.directory_consent,
      surveys_consent: !!user.surveys_consent,
      newsletter: user.newsletter ?? true,
      service_info: user.service_info ?? true,
    });
  }
}
