import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { AuthService } from '../../core/auth/auth.service';
import { CARD_IMPORTS } from '../../../theme/ui/card';

@Component({
  selector: 'app-service-info-status',
  imports: [CARD_IMPORTS, RouterLink, BUTTON_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container auth-wrap">
        <mat-card class="auth-card" size="lg">
          <h1>Servisne informacije</h1>
          @if (stanje() === 'skola-odjava') {
            <p class="mb-2">Odjava je sačuvana. Na ovu adresu škole više nećemo slati takmičenja ni seminare.</p>
            <p class="muted small mb-4">
              Ako se predomislite, kolega iz škole može ponovo da upiše mejl škole u svom profilu na Fiskulturi.
            </p>
            <a mat-flat-button routerLink="/vesti">Pogledaj vesti</a>
          } @else {
            <p class="mb-2">Isključili ste servisne informacije: više vam nećemo slati mejl za takmičenja, seminare i konkurse.</p>
            <p class="muted small mb-4">Možete ih ponovo uključiti u profilu, a sve najave su i dalje na portalu.</p>
            @if (auth.isAuthenticated()) {
              <a mat-flat-button routerLink="/profil">Moj profil</a>
            } @else {
              <a mat-flat-button routerLink="/vesti">Pogledaj vesti</a>
            }
          }
        </mat-card>
      </div>
    </section>
  `,
})
export class ServiceInfoStatus {
  readonly stanje = input<string>();
  protected readonly auth = inject(AuthService);
}
