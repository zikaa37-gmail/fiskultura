import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ScriptService } from '../core/script/script.service';
import { BUTTON_IMPORTS } from '../../theme/ui/button';

@Component({
  selector: 'app-script-toggle',
  imports: [BUTTON_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: inline-flex;
    }

    .script-toggle {
      min-width: 44px;
      letter-spacing: 0.02em;
    }

    .script-toggle-wide {
      margin-top: 8px;
    }
  `,
  template: `
    <button type="button" mat-stroked-button theme="tertiary" [wrap]="wide()" class="script-toggle" [class.script-toggle-wide]="wide()" [attr.aria-label]="label()" [title]="label()" (click)="script.toggle()">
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
