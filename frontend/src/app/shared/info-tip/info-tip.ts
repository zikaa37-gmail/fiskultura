import { ChangeDetectionStrategy, Component, inject, Injector, input, signal } from '@angular/core';
import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition, createRepositionScrollStrategy } from '@angular/cdk/overlay';
import { ICON_BUTTON_IMPORTS } from '../../../theme/ui/icon-button';

const POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
];

const VIEWPORT_MARGIN = { start: 16, top: 16, end: 0, bottom: 0 };

@Component({
  selector: 'app-info-tip',
  imports: [ICON_BUTTON_IMPORTS, CdkOverlayOrigin, CdkConnectedOverlay],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'info-tip',
    '(document:keydown.escape)': 'close()',
  },
  template: `
    <button
      #origin="cdkOverlayOrigin"
      cdkOverlayOrigin
      type="button"
      app-icon-button
      theme="ghost"
      icon="info"
      class="info-tip-trigger"
      [label]="label()"
      [attr.aria-expanded]="open()"
      (click)="open.set(!open())"
    ></button>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayViewportMargin]="viewportMargin"
      [cdkConnectedOverlayPush]="true"
      [cdkConnectedOverlayHasBackdrop]="true"
      cdkConnectedOverlayBackdropClass="cdk-overlay-transparent-backdrop"
      [cdkConnectedOverlayScrollStrategy]="scrollStrategy"
      (backdropClick)="close()"
      (detach)="close()"
    >
      <div class="info-tip-popover" role="note">
        <ng-content />
      </div>
    </ng-template>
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
    .info-tip-popover {
      width: min(320px, calc(100vw - 32px));
      padding: 12px 16px;
      border: 1px solid var(--color-border);
      border-radius: 8px;
      background: var(--color-surface);
      box-shadow: var(--shadow);
      color: var(--color-text);
      font-size: 14px;
      font-weight: 400;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
  `,
})
export class InfoTip {
  readonly label = input('Objašnjenje');

  protected readonly open = signal(false);
  protected readonly positions = POSITIONS;
  protected readonly viewportMargin = VIEWPORT_MARGIN;
  protected readonly scrollStrategy = createRepositionScrollStrategy(inject(Injector));

  protected close(): void {
    this.open.set(false);
  }
}
