import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SuggestionsStatusService } from '../../core/inbox/suggestions-status.service';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-suggestions-badge',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'suggestions-badges' },
  template: `
    @if (status.open(); as count) {
      <a class="count-badge" routerLink="/admin/predlozi" [attr.aria-label]="'Za obradu: ' + status.suggestions() + ' predloga i ' + status.drafts() + ' nacrta vesti'" [title]="'Za obradu: ' + status.suggestions() + ' predloga i ' + status.drafts() + ' nacrta vesti'">
        <app-icon name="news" [size]="20" />
        <span class="count-badge-number">{{ count > 99 ? '99+' : count }}</span>
      </a>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      gap: 4px;
    }
    .count-badge {
      position: relative;
      display: inline-grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 1px solid var(--color-border);
      border-radius: 12px;
      background: var(--color-surface);
      color: var(--color-text);
      text-decoration: none;
    }
    .count-badge:hover {
      border-color: var(--color-primary);
      color: var(--color-primary);
    }
    .count-badge-number {
      position: absolute;
      top: 2px;
      right: 0;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border: 2px solid var(--color-surface);
      border-radius: 999px;
      background: var(--color-rose);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      line-height: 14px;
      text-align: center;
    }
  `,
})
export class SuggestionsBadge {
  protected readonly status = inject(SuggestionsStatusService);
}
