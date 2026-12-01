import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ScriptService } from '../core/script/script.service';

@Component({
  selector: 'app-script-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: inline-flex;
    }

    .script-toggle {
      display: inline-grid;
      place-items: center;
      min-width: 44px;
      height: 44px;
      padding: 0 8px;
      border: 1px solid var(--color-border);
      border-radius: 12px;
      background: var(--color-surface);
      color: var(--color-text);
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      cursor: pointer;
    }

    .script-toggle-wide {
      justify-content: start;
      width: 100%;
      margin-top: 8px;
      padding: 0 12px;
      font-size: 0.9375rem;
      font-weight: 600;
    }

    .script-toggle:hover {
      border-color: var(--color-primary);
    }

    .script-toggle:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
  `,
  template: `
    <button type="button" class="script-toggle" [class.script-toggle-wide]="wide()" [attr.aria-label]="label()" [title]="label()" (click)="script.toggle()">
      @if (wide()) {
        <span translate="no">{{ script.script() === 'cir' ? 'Prikaži latinicom' : 'Прикажи ћирилицом' }}</span>
      } @else {
        <span translate="no">{{ script.script() === 'cir' ? 'Lat' : 'Ћир' }}</span>
      }
    </button>
  `,
})
export class ScriptToggle {
  readonly wide = input(false);
  protected readonly script = inject(ScriptService);
  protected readonly label = computed(() => (this.script.script() === 'cir' ? 'Prebaci na latinicu' : 'Prebaci na ćirilicu'));
}
