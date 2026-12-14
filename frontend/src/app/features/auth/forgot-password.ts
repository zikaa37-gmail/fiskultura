import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { Honeypot } from '../../shared/honeypot/honeypot';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../core/auth/auth.service';
import { apiErrorMessage } from '../../core/http/api';
import { CARD_IMPORTS } from '../../../theme/ui/card';

@Component({
  selector: 'app-forgot-password',
  imports: [Honeypot, CARD_IMPORTS, ReactiveFormsModule, RouterLink, BUTTON_IMPORTS, FORM_FIELD_IMPORTS, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container auth-wrap">
        <mat-card class="auth-card" size="lg">
          <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()">
            <h1>Zaboravljena lozinka</h1>
            @if (sentMessage(); as message) {
              <p>{{ message }}</p>
              <a mat-stroked-button routerLink="/prijava" [queryParams]="{ email: form.controls.email.value || null }">Na prijavu</a>
            } @else {
              <p class="muted">Upiši mejl naloga i poslaćemo ti link za novu lozinku.</p>
              <mat-form-field appearance="outline">
                <mat-label>Mejl</mat-label>
                <input matInput type="email" formControlName="email" autocomplete="email" />
              </mat-form-field>
              @if (error(); as message) {
                <p class="form-error" role="alert">{{ message }}</p>
              }
              <app-honeypot [control]="form.controls.website" />
              <button type="submit" mat-flat-button [disabled]="busy()">Pošalji link</button>
            }
          </form>
        </mat-card>
      </div>
    </section>
  `,
})
export class ForgotPassword {
  readonly email = input<string>();

  readonly #auth = inject(AuthService);

  protected readonly form = inject(NonNullableFormBuilder).group({ email: ['', [Validators.required, Validators.email]], website: [''] });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly sentMessage = signal<string | null>(null);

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
    this.busy.set(true);
    this.#auth.forgotPassword(this.form.controls.email.value, this.form.controls.website.value).subscribe({
      next: (response) => this.sentMessage.set(response.message),
      error: (error) => {
        this.error.set(apiErrorMessage(error));
        this.busy.set(false);
      },
    });
  }
}
