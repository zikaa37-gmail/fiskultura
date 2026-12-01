import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-newsletter-status',
  imports: [RouterLink, BUTTON_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container auth-wrap">
        <div class="auth-card">
          <h1>Pregled novosti</h1>
          @if (stanje() === 'prijava') {
            <p class="mb-4">Ponovo ćete dobijati pregled novosti sa Fiskulture dva puta mesečno. Drago nam je što ste se vratili!</p>
          } @else {
            <p class="mb-2">Odjavljeni ste. Više vam nećemo slati pregled novosti.</p>
            <p class="muted small mb-4">
              Jednom u šest meseci možemo da vas pitamo da li ste se predomislili. Pregled možete ponovo uključiti i sami, u
              profilu.
            </p>
          }
          @if (auth.isAuthenticated()) {
            <a mat-flat-button routerLink="/profil">Moj profil</a>
          } @else {
            <a mat-flat-button routerLink="/vesti">Na vesti</a>
          }
        </div>
      </div>
    </section>
  `,
})
export class NewsletterStatus {
  readonly stanje = input<string>();
  protected readonly auth = inject(AuthService);
}
