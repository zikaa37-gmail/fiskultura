import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { AuthService } from '../../core/auth/auth.service';
import { Icon } from '../icon/icon';
import { CARD_IMPORTS } from '../../../theme/ui/card';

@Component({
  selector: 'app-join-cta',
  imports: [CARD_IMPORTS, RouterLink, BUTTON_IMPORTS, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './join-cta.scss',
  template: `
    @if (!auth.isAuthenticated()) {
      <mat-card class="join-cta" tint accent="lime">
        <span class="tint-icon"><app-icon name="people" [size]="20" /></span>
        <div class="join-cta-text">
          <strong>{{ title() }}</strong>
          <span class="small">{{ text() }}</span>
        </div>
        <a mat-flat-button routerLink="/registracija">Napravi nalog</a>
      </mat-card>
    }
  `,
})
export class JoinCta {
  protected readonly auth = inject(AuthService);
  readonly title = input('Pridruži se kolegama');
  readonly text = input(
    'Besplatno: propisi, pitanja i odgovori, pravila sportova, obaveštenja mejlom i imenik kolega.',
  );
}
