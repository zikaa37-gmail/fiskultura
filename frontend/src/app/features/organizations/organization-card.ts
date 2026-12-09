import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrgLinks } from '../../shared/org-links/org-links';
import { Organization, ORGANIZATION_LEVEL_LABELS, ORGANIZATION_TYPE_LABELS } from '../../core/content/content.model';
import { CHIP_IMPORTS } from '../../../theme/ui/chip';
import { CARD_IMPORTS } from '../../../theme/ui/card';

@Component({
  selector: 'app-organization-card',
  imports: [CARD_IMPORTS, CHIP_IMPORTS, RouterLink, OrgLinks],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './organization-card.scss',
  template: `
    @let item = organization();
    <mat-card class="module" size="lg" accent="violet">
      <mat-chip [tone]="item.status === 'aktivno' ? 'ok' : 'muted'">{{ typeLabels[item.type] }} · {{ levelLabels[item.level] }}</mat-chip>
      <h3>
        <a class="post-title" [routerLink]="['/udruzenja', item.slug]">{{ item.name }}</a>
        @if (item.short_name) {
          <span class="muted short-name">({{ item.short_name }})</span>
        }
      </h3>
      @if (item.city) {
        <span class="muted small">{{ item.city }}</span>
      }
      <p>{{ item.description }}</p>
      <app-org-links [organization]="item" />
    </mat-card>
  `,
})
export class OrganizationCard {
  readonly organization = input.required<Organization>();
  protected readonly typeLabels = ORGANIZATION_TYPE_LABELS;
  protected readonly levelLabels = ORGANIZATION_LEVEL_LABELS;
}
