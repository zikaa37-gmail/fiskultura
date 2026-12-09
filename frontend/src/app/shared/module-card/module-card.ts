import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Icon, IconName } from '../icon/icon';
import { ModuleAccent, ModuleStatus } from '../../content/portal-content';
import { CHIP_IMPORTS } from '../../../theme/ui/chip';
import { CARD_IMPORTS } from '../../../theme/ui/card';

@Component({
  selector: 'app-module-card',
  imports: [CARD_IMPORTS, CHIP_IMPORTS, NgTemplateOutlet, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #body>
      <span class="module-icon"><app-icon [name]="icon()" [size]="26" /></span>
      <h3>{{ title() }}</h3>
      <p>{{ description() }}</p>
      <mat-chip [tone]="status() !== 'soon' ? 'ok' : 'muted'">{{ statusLabel() }}</mat-chip>
    </ng-template>

    @if (route(); as path) {
      <a appCardLink [routerLink]="path">
        <mat-card class="module" size="lg" [accent]="accent()"><ng-container [ngTemplateOutlet]="body" /></mat-card>
      </a>
    } @else if (href(); as url) {
      <a appCardLink [href]="url" target="_blank" rel="noopener">
        <mat-card class="module" size="lg" [accent]="accent()"><ng-container [ngTemplateOutlet]="body" /></mat-card>
      </a>
    } @else {
      <mat-card class="module" size="lg" [accent]="accent()"><ng-container [ngTemplateOutlet]="body" /></mat-card>
    }
  `,
})
export class ModuleCard {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly icon = input.required<IconName>();
  readonly accent = input<ModuleAccent>('primary');
  readonly status = input<ModuleStatus>('soon');
  readonly statusLabel = input.required<string>();
  readonly route = input<string>();
  readonly href = input<string>();
}
