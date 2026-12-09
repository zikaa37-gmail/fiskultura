import { ChangeDetectionStrategy, Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { ICON_BUTTON_IMPORTS } from '../../../theme/ui/icon-button';

const GUTTER = 16;
const WIDTH = 320;

@Component({
  selector: 'app-info-tip',
  imports: [ICON_BUTTON_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'info-tip',
    '(document:keydown.escape)': 'close()',
    '(window:resize)': 'close()',
    '(window:scroll)': 'close()',
  },
  template: `
    <button #trigger type="button" app-icon-button theme="ghost" icon="info" class="info-tip-trigger" [label]="label()" [attr.aria-expanded]="!!position()" (click)="toggle()"></button>
    @if (position(); as pos) {
      <div class="info-tip-backdrop" (click)="close()"></div>
      <div class="info-tip-popover" role="note" [style.top.px]="pos.top" [style.left.px]="pos.left" [style.width.px]="pos.width">
        <ng-content />
      </div>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      vertical-align: middle;
    }
    .info-tip-trigger[aria-expanded='true'] {
      color: var(--color-primary);
      background: var(--color-tertiary);
    }
    .info-tip-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
    }
    .info-tip-popover {
      position: fixed;
      z-index: 1001;
      padding: 12px 16px;
      border: 1px solid var(--color-border);
      border-radius: 8px;
      background: var(--color-surface);
      box-shadow: var(--shadow);
      color: var(--color-text);
      font-size: 14px;
      font-weight: 400;
      line-height: 1.5;
    }
  `,
})
export class InfoTip {
  readonly label = input('Objašnjenje');

  protected readonly position = signal<{ top: number; left: number; width: number } | null>(null);
  private readonly trigger = viewChild.required('trigger', { read: ElementRef<HTMLButtonElement> });

  protected toggle(): void {
    if (this.position()) {
      this.close();
      return;
    }
    const rect = this.trigger().nativeElement.getBoundingClientRect();
    const viewport = document.documentElement.clientWidth;
    const width = Math.min(WIDTH, viewport - 2 * GUTTER);
    const left = Math.max(GUTTER, Math.min(rect.left, viewport - GUTTER - width));
    this.position.set({ top: rect.bottom + 4, left, width });
  }

  protected close(): void {
    this.position.set(null);
  }
}
