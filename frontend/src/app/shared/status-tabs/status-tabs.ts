import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';

export interface StatusTab {
  value: string;
  label: string;
  count?: number | null;
  alert?: boolean;
}

@Component({
  selector: 'app-status-tabs',
  imports: [MatTabsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav mat-tab-nav-bar class="status-tabs mb-3" [tabPanel]="panel" mat-stretch-tabs="false" [attr.aria-label]="label()">
      @for (tab of tabs(); track tab.value) {
        <a
          mat-tab-link
          [routerLink]="[]"
          [queryParams]="query(tab.value)"
          queryParamsHandling="merge"
          [active]="active() === tab.value"
        >
          {{ tab.label }}
          @if (tab.count) {
            <span class="status-tab-count" [class.status-tab-alert]="tab.alert" [attr.aria-label]="'(' + tab.count + ')'">{{ tab.count > 99 ? '99+' : tab.count }}</span>
          }
        </a>
      }
    </nav>
    <mat-tab-nav-panel #panel />
  `,
  styles: `
    :host {
      display: block;
    }
    .status-tabs {
      border-bottom: 1px solid var(--color-border);
    }
    .status-tab-count {
      display: inline-grid;
      place-items: center;
      min-width: 20px;
      height: 20px;
      margin-left: 6px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--color-surface-alt);
      color: var(--color-text);
      font-size: 12px;
      font-weight: 700;
    }
    .status-tab-alert {
      background: var(--color-rose);
      color: #fff;
    }
  `,
})
export class StatusTabs {
  readonly tabs = input.required<StatusTab[]>();
  readonly active = input.required<string>();
  readonly param = input('status');
  readonly label = input('Prikaz');

  protected query(value: string): Record<string, string | null> {
    return { [this.param()]: value || null, strana: null };
  }
}
