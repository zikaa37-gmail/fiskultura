import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Honeypot } from '../../shared/honeypot/honeypot';
import { PasswordToggle } from '../../shared/password-toggle/password-toggle';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { TOGGLE_IMPORTS } from '../../../theme/ui/toggle';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../../core/auth/auth.service';
import { MEMBER_STATUS_LABELS, MEMBER_STATUSES, MemberStatus } from '../../core/auth/user.model';
import { apiErrorMessage } from '../../core/http/api';
import { formatPhone, isPhoneFilled } from '../../core/phone';
import { PhoneField } from '../../shared/phone-field/phone-field';
import { CARD_IMPORTS } from '../../../theme/ui/card';
import { FieldLabel } from '../../shared/field-label/field-label';
import { PhotoUpload } from '../../shared/photo-upload/photo-upload';

@Component({
  selector: 'app-register',
  imports: [Honeypot, PhotoUpload, FieldLabel, PhoneField, CARD_IMPORTS, PasswordToggle, ReactiveFormsModule, RouterLink, BUTTON_IMPORTS, TOGGLE_IMPORTS, FORM_FIELD_IMPORTS, MatInputModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container auth-wrap">
        @if (sentMessage(); as message) {
          <mat-card class="auth-card" size="lg">
            <h1>Proveri mejl</h1>
            <p>{{ message }}</p>
            <p class="muted">
              Link stiže sa adrese obavestenja&#64;fiskultura.rs. Ako ga ne vidiš, pogledaj i folder za neželjenu poštu.
              Kad klikneš na link, odmah si prijavljen i ostaješ prijavljen na tom uređaju.
            </p>
            <a mat-stroked-button routerLink="/prijava">Na prijavu</a>
          </mat-card>
        } @else {
          <mat-card class="auth-card" size="lg">
            <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()">
              <h1>Pridruži se struci</h1>
              <p class="muted">
                Vesti i udruženja su javni. Nalog je besplatan i otvara propise, pitanja i odgovore, pravila sportova sa PDF uputstvima, obaveštenja po izboru,
                pitanja uredništvu, imenik kolega i glas struke u anketama.
              </p>
              <div class="labeled-field">
                <app-field-label for="reg-ime-i-prezime" text="Ime i prezime" />
                <mat-form-field appearance="outline">
                  <input id="reg-ime-i-prezime" matInput formControlName="name" autocomplete="name" />
                </mat-form-field>
              </div>
              <div class="labeled-field">
                <app-field-label for="reg-mejl" text="Mejl" />
                <mat-form-field appearance="outline">
                  <input id="reg-mejl" matInput type="email" formControlName="email" autocomplete="email" />
                </mat-form-field>
              </div>
              <app-phone-field [(value)]="phone" [(touched)]="phoneTouched" />
              <app-photo-upload [name]="form.controls.name.value" (picked)="photo.set($event)" />
              <div class="labeled-field">
                <app-field-label for="reg-lozinka" text="Lozinka" info="Najmanje 8 znakova" />
                <mat-form-field appearance="outline">
                  <input id="reg-lozinka" #pw1 matInput type="password" formControlName="password" autocomplete="new-password" />
                  <app-password-toggle matSuffix [input]="pw1" />
                </mat-form-field>
              </div>
              <div class="labeled-field">
                <app-field-label for="reg-ja-sam" text="Ja sam" />
                <mat-form-field appearance="outline">
                  <mat-select id="reg-ja-sam" formControlName="member_status">
                    @for (status of statuses; track status) {
                      <mat-option [value]="status">{{ statusLabels[status] }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
              <p class="small muted">Školu, opštinu i okrug možeš da dodaš kasnije u profilu.</p>
              <mat-slide-toggle formControlName="directory_consent">
                Prikaži me u imeniku struke
                <span class="small muted consent-note">Ime, status, škola, opština i okrug, samo članovima koji su i sami u imeniku. Mejl se ne prikazuje.</span>
              </mat-slide-toggle>
              <mat-slide-toggle formControlName="surveys_consent">
                Pozivaj me na ankete i inicijative struke
                <span class="small muted consent-note">Povremeni mejl kad struka treba da kaže svoje mišljenje. Obe saglasnosti menjaš u profilu kad hoćeš.</span>
              </mat-slide-toggle>
              @if (error(); as message) {
                <p class="form-error" role="alert">{{ message }}</p>
              }
              <app-honeypot [control]="form.controls.website" />
              <button type="submit" mat-flat-button [disabled]="busy()">Napravi nalog</button>
              <div class="auth-links">
                <a class="inline-link" routerLink="/prijava">Već imam nalog</a>
              </div>
            </form>
          </mat-card>
        }
      </div>
    </section>
  `,
})
export class Register {
  readonly #auth = inject(AuthService);

  protected readonly statuses = MEMBER_STATUSES;
  protected readonly statusLabels = MEMBER_STATUS_LABELS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    member_status: ['' as MemberStatus | '', Validators.required],
    directory_consent: [true],
    surveys_consent: [true],
    website: [''],
  });
  protected readonly phone = signal('');
  protected readonly photo = signal<Blob | null>(null);
  protected readonly phoneTouched = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly sentMessage = signal<string | null>(null);

  protected submit(): void {
    this.phoneTouched.set(true);
    if (this.form.invalid || !isPhoneFilled(this.phone())) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.busy.set(true);
    this.error.set(null);
    this.#auth
      .register({
        name: value.name,
        email: value.email,
        phone: formatPhone(this.phone()) ?? '',
        password: value.password,
        password_confirmation: value.password,
        member_status: value.member_status || null,
        directory_consent: value.directory_consent,
        surveys_consent: value.surveys_consent,
        source: this.#auth.source(),
        website: value.website,
      }, this.photo())
      .subscribe({
        next: (response) => this.sentMessage.set(response.message),
        error: (error) => {
          this.error.set(apiErrorMessage(error));
          this.busy.set(false);
        },
      });
  }
}
