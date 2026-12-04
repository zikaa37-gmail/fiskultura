import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { AuthService } from '../../core/auth/auth.service';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { MailPreferences } from './mail-preferences';
import { Subscription } from './subscription.model';
import { CARD_IMPORTS } from '../../../theme/ui/card';

type Mode = 'public' | 'link' | 'mine';

@Component({
  selector: 'app-notifications',
  imports: [CARD_IMPORTS, RouterLink, MatProgressBarModule, BUTTON_IMPORTS, MailPreferences],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .actions {
      display: grid;
      gap: 8px;
    }
  `,
  template: `
    <section class="section">
      <div class="container auth-wrap">
        <mat-card class="auth-card" size="lg">
          <p class="eyebrow">Obaveštenja mejlom</p>
          <h1>{{ mode() === 'public' ? 'Pregled novosti mejlom' : 'Moja obaveštenja' }}</h1>

          @switch (mode()) {
            @case ('mine') {
              <p class="muted mb-3" translate="no">{{ userEmail() }}</p>
              <app-mail-preferences class="mb-4" [(newsletter)]="newsletter" [(serviceInfo)]="serviceInfo" />
              @if (error(); as message) {
                <p class="form-error" role="alert">{{ message }}</p>
              }
              @if (savedMessage(); as message) {
                <p class="mb-3" role="status">{{ message }}</p>
              }
              <div class="actions">
                <button type="button" mat-flat-button [disabled]="busy()" (click)="saveMine()">Sačuvaj</button>
              </div>
            }
            @case ('link') {
              @if (loading()) {
                <mat-progress-bar mode="indeterminate" />
              } @else if (loadError(); as message) {
                <p class="form-error" role="alert">{{ message }}</p>
              } @else if (subscription(); as current) {
                <p class="muted mb-2" translate="no">{{ current.email }}</p>
                <p class="mb-4">{{ current.active ? 'Na ovu adresu šaljemo pregled novosti dva puta mesečno.' : 'Na ovu adresu više ne šaljemo obaveštenja.' }}</p>
                @if (error(); as message) {
                  <p class="form-error" role="alert">{{ message }}</p>
                }
                <div class="actions">
                  @if (current.active) {
                    <button type="button" mat-stroked-button theme="danger" [disabled]="busy()" (click)="setLink(false)">Isključi obaveštenja</button>
                  } @else {
                    <button type="button" mat-flat-button [disabled]="busy()" (click)="setLink(true)">Uključi ponovo</button>
                  }
                </div>
              }
            }
            @default {
              <p class="mb-3">
                Kolegama sa nalogom na portalu šaljemo pregled novosti 1. i 15. u mesecu: seminare, takmičenja i konkurse, vesti iz prosvete i
                tekstove kolega. Takmičenja, seminari i konkursi za tvoj nivo škole i okrug stižu i odmah, čim se objave.
              </p>
              <p class="muted mb-4">Vesti ne šaljemo pojedinačno, a odjava je jednim klikom iz svakog mejla. Nalog je besplatan.</p>
              <div class="actions">
                <a mat-flat-button routerLink="/registracija">Napravi nalog</a>
                <a mat-stroked-button routerLink="/prijava">Prijavi se</a>
              </div>
            }
          }
        </mat-card>
      </div>
    </section>
  `,
})
export class NotificationsPage {
  readonly id = input<string>();
  readonly token = input<string>();

  readonly #http = inject(HttpClient);
  readonly #auth = inject(AuthService);

  protected readonly mode = computed<Mode>(() => (this.id() && this.token() ? 'link' : this.#auth.isAuthenticated() ? 'mine' : 'public'));
  protected readonly userEmail = computed(() => this.#auth.currentUser()?.email ?? '');
  protected readonly newsletter = signal(true);
  protected readonly serviceInfo = signal(true);
  protected readonly subscription = signal<Subscription | null>(null);

  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly savedMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      const user = this.#auth.currentUser();
      this.newsletter.set(user?.newsletter ?? true);
      this.serviceInfo.set(user?.service_info ?? true);
    });
    effect(() => {
      if (this.mode() !== 'link') {
        return;
      }
      this.loading.set(true);
      this.loadError.set(null);
      this.#http.post<Subscription>(`${API_URL}/subscriptions/manage`, this.#linkParams()).subscribe({
        next: (subscription) => {
          this.subscription.set(subscription);
          this.loading.set(false);
        },
        error: (error) => {
          this.loadError.set(apiErrorMessage(error, 'Link nije ispravan ili prijava više ne postoji.'));
          this.loading.set(false);
        },
      });
    });
  }

  protected saveMine(): void {
    this.busy.set(true);
    this.error.set(null);
    this.savedMessage.set(null);
    this.#auth.updateMail({ newsletter: this.newsletter(), service_info: this.serviceInfo() }).subscribe({
      next: () => {
        this.savedMessage.set('Sačuvano.');
        this.busy.set(false);
      },
      error: (error) => this.#fail(error),
    });
  }

  protected setLink(active: boolean): void {
    const current = this.subscription();
    if (!current) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.#http
      .patch<Subscription>(`${API_URL}/subscriptions/manage`, {
        ...this.#linkParams(),
        frequency: current.frequency,
        categories: current.categories,
        organization_ids: current.organization_ids,
        active,
      })
      .subscribe({
        next: (subscription) => {
          this.subscription.set(subscription);
          this.busy.set(false);
        },
        error: (error) => this.#fail(error),
      });
  }

  #linkParams(): { id: number; token: string } {
    return { id: Number(this.id()), token: this.token() ?? '' };
  }

  #fail(error: unknown): void {
    this.error.set(apiErrorMessage(error));
    this.busy.set(false);
  }
}
