import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { PasswordToggle } from '../../shared/password-toggle/password-toggle';
import { HttpClient, httpResource } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { TOGGLE_IMPORTS } from '../../../theme/ui/toggle';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MEMBER_STATUS_LABELS, MemberStatus } from '../../core/auth/user.model';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { DISTRICTS } from '../../content/districts';
import { cleanSchools, SchoolsField } from '../../shared/school-field/schools-field';
import { UserSchool } from '../../core/auth/user.model';
import { Institution, matchDistrict } from '../community/institution.model';
import { formatPhone, isPhoneFilled } from '../../core/phone';
import { PhoneField } from '../../shared/phone-field/phone-field';
import { CARD_IMPORTS } from '../../../theme/ui/card';
import { FieldLabel } from '../../shared/field-label/field-label';

interface Invitation {
  name: string;
  email: string;
  phone: string | null;
  member_status: MemberStatus | null;
  school: string | null;
  schools: UserSchool[];
  municipality: string | null;
  district: string | null;
}

@Component({
  selector: 'app-complete-registration',
  imports: [FieldLabel, CARD_IMPORTS, PasswordToggle, FormsModule, RouterLink, BUTTON_IMPORTS, TOGGLE_IMPORTS, FORM_FIELD_IMPORTS, MatInputModule, MatSelectModule, PhoneField, SchoolsField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container auth-wrap">
        <mat-card class="auth-card" size="lg">
          <form class="auth-form" (ngSubmit)="submit()">
            <h1>Završetak registracije</h1>
            @if (doneMessage(); as message) {
              <p>{{ message }}</p>
              <a mat-flat-button routerLink="/prijava">Prijavi se</a>
            } @else if (invitation(); as data) {
              <p>Dobro došli, {{ data.name }}. Proverite podatke za nalog <strong>{{ data.email }}</strong> i postavite lozinku.</p>
              <div class="labeled-field">
                <app-field-label for="complete-ime-i-prezime" text="Ime i prezime" />
                <mat-form-field appearance="outline">
                  <input id="complete-ime-i-prezime" matInput name="name" required maxlength="120" autocomplete="name" [ngModel]="name()" (ngModelChange)="name.set($event)" />
                </mat-form-field>
              </div>
              <app-phone-field class="mb-4" [(value)]="phone" [(touched)]="phoneTouched" />
              <div class="labeled-field">
                <app-field-label for="complete-status" text="Status" />
                <mat-form-field appearance="outline">
                  <mat-select id="complete-status" name="member_status" [ngModel]="memberStatus()" (ngModelChange)="memberStatus.set($event)">
                    @for (option of statuses; track option) {
                      <mat-option [value]="option">{{ statusLabels[option] }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
              <app-schools-field class="mb-4" [(value)]="schools" (picked)="pickSchool($event)" />
              <div class="labeled-field">
                <app-field-label for="complete-opstina" text="Opština" />
                <mat-form-field appearance="outline">
                  <input id="complete-opstina" matInput name="municipality" maxlength="120" [ngModel]="municipality()" (ngModelChange)="municipality.set($event)" />
                </mat-form-field>
              </div>
              <div class="labeled-field">
                <app-field-label for="complete-okrug" text="Okrug" />
                <mat-form-field appearance="outline">
                  <mat-select id="complete-okrug" name="district" [ngModel]="district()" (ngModelChange)="district.set($event)">
                    @for (option of districts; track option) {
                      <mat-option [value]="option">{{ option }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
              <div class="labeled-field">
                <app-field-label for="complete-lozinka" text="Lozinka" info="Najmanje 8 znakova" />
                <mat-form-field appearance="outline">
                  <input id="complete-lozinka" #pwc matInput name="password" type="password" required minlength="8" autocomplete="new-password" [ngModel]="password()" (ngModelChange)="password.set($event)" />
                  <app-password-toggle matSuffix [input]="pwc" />
                </mat-form-field>
              </div>
              <mat-slide-toggle name="directory_consent" [ngModel]="directoryConsent()" (ngModelChange)="directoryConsent.set($event)">Prikaži me u imeniku članova</mat-slide-toggle>
              <mat-slide-toggle name="surveys_consent" [ngModel]="surveysConsent()" (ngModelChange)="surveysConsent.set($event)">Povremeno me pozovite na stručne ankete</mat-slide-toggle>
              @if (error(); as message) {
                <p class="form-error" role="alert">{{ message }}</p>
              }
              <button type="submit" mat-flat-button [disabled]="busy() || !name().trim() || password().length < 8">Završi registraciju</button>
            } @else if (invalid()) {
              <p class="form-error" role="alert">Poziv je istekao ili je već iskorišćen. Zatražite novi od uredništva ili se prijavite ako već imate lozinku.</p>
              <a mat-flat-button routerLink="/prijava">Prijava</a>
            } @else {
              <p class="muted">Učitavanje poziva…</p>
            }
          </form>
        </mat-card>
      </div>
    </section>
  `,
})
export class CompleteRegistration {
  readonly token = input<string>();

  readonly #http = inject(HttpClient);

  protected readonly statuses = Object.keys(MEMBER_STATUS_LABELS) as MemberStatus[];
  protected readonly statusLabels = MEMBER_STATUS_LABELS;
  protected readonly districts = DISTRICTS;

  protected pickSchool(school: Institution): void {
    if (!this.municipality() && (school.municipality || school.place)) {
      this.municipality.set(school.municipality ?? school.place ?? '');
    }
    const district = matchDistrict(school.district, DISTRICTS);
    if (!this.district() && district) {
      this.district.set(district);
    }
  }

  protected readonly resource = httpResource<Invitation>(() => {
    const token = this.token();
    return token ? { url: `${API_URL}/auth/invitation`, method: 'POST', body: { token } } : undefined;
  });
  protected readonly invitation = computed(() => (this.resource.hasValue() ? this.resource.value() : null));
  protected readonly invalid = computed(() => !this.token() || this.resource.status() === 'error');

  protected readonly name = linkedSignal(() => this.invitation()?.name ?? '');
  protected readonly phone = linkedSignal(() => this.invitation()?.phone ?? '');
  protected readonly phoneTouched = signal(false);
  protected readonly memberStatus = linkedSignal<MemberStatus | null>(() => this.invitation()?.member_status ?? null);
  protected readonly schools = linkedSignal<UserSchool[]>(() => this.invitation()?.schools ?? []);
  protected readonly municipality = linkedSignal(() => this.invitation()?.municipality ?? '');
  protected readonly district = linkedSignal<string | null>(() => this.invitation()?.district ?? null);
  protected readonly password = signal('');
  protected readonly directoryConsent = signal(true);
  protected readonly surveysConsent = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly doneMessage = signal<string | null>(null);

  protected submit(): void {
    this.phoneTouched.set(true);
    if (this.busy() || !this.name().trim() || this.password().length < 8 || !isPhoneFilled(this.phone())) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.#http
      .post<{ message: string }>(`${API_URL}/auth/invitation/complete`, {
        token: this.token(),
        name: this.name().trim(),
        phone: formatPhone(this.phone()),
        member_status: this.memberStatus(),
        schools: cleanSchools(this.schools()),
        municipality: this.municipality().trim() || null,
        district: this.district(),
        password: this.password(),
        password_confirmation: this.password(),
        directory_consent: this.directoryConsent(),
        surveys_consent: this.surveysConsent(),
      })
      .subscribe({
        next: (response) => this.doneMessage.set(response.message),
        error: (error) => {
          this.error.set(apiErrorMessage(error));
          this.busy.set(false);
        },
      });
  }
}
