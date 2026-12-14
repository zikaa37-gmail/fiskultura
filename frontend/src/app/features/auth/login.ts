import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { Honeypot } from '../../shared/honeypot/honeypot';
import { PasswordToggle } from '../../shared/password-toggle/password-toggle';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../core/auth/auth.service';
import { apiErrorMessage } from '../../core/http/api';
import { NotificationService } from '../../core/notification.service';
import { CARD_IMPORTS } from '../../../theme/ui/card';

@Component({
  selector: 'app-login',
  imports: [Honeypot, CARD_IMPORTS, PasswordToggle, ReactiveFormsModule, RouterLink, BUTTON_IMPORTS, FORM_FIELD_IMPORTS, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container auth-wrap">
        <mat-card class="auth-card" size="lg">
          <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()">
            <h1>Prijava</h1>
            <p class="muted">Prijavi se da pratiš vesti i udruženja i dobijaš obaveštenja.</p>
            <mat-form-field appearance="outline">
              <mat-label>Mejl</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="email" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Lozinka</mat-label>
              <input #pw1 matInput type="password" formControlName="password" autocomplete="current-password" />
              <app-password-toggle matSuffix [input]="pw1" />
            </mat-form-field>
            @if (error(); as message) {
              <p class="form-error" role="alert">{{ message }}</p>
            }
            @if (unverified()) {
              <button type="button" mat-button (click)="resend()">Pošalji ponovo link za potvrdu</button>
            }
            <app-honeypot [control]="form.controls.website" />
            <button type="submit" mat-flat-button [disabled]="busy()">Prijavi se</button>
            <div class="auth-links">
              <a class="inline-link" routerLink="/zaboravljena-lozinka" [queryParams]="{ email: form.controls.email.value || null }">Zaboravljena lozinka</a>
              <a class="inline-link" routerLink="/registracija">Napravi nalog</a>
            </div>
          </form>
        </mat-card>
      </div>
    </section>
  `,
})
export class Login {
  readonly povratak = input<string>();
  readonly email = input<string>();

  readonly #auth = inject(AuthService);
  readonly #router = inject(Router);
  readonly #notifications = inject(NotificationService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    website: [''],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly unverified = signal(false);

  constructor() {
    effect(() => {
      const email = this.email();
      if (email && !this.form.controls.email.value) {
        this.form.controls.email.setValue(email);
      }
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set(null);
    this.#auth.login(email, password).subscribe({
      next: () => this.#router.navigateByUrl(this.povratak() || this.#auth.homeUrl()),
      error: (error) => {
        const message = apiErrorMessage(error);
        this.error.set(message);
        this.unverified.set(message.includes('potvrđena'));
        this.busy.set(false);
      },
    });
  }

  protected resend(): void {
    this.#auth.resendVerification(this.form.controls.email.value, this.form.controls.website.value).subscribe({
      next: (response) => this.#notifications.show(response.message),
      error: (error) => this.#notifications.show(apiErrorMessage(error)),
    });
  }
}
