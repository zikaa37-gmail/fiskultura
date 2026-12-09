import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RULES_SPORT } from './rules-sport';
import { RuleFocus } from './rules-types';

@Component({
  selector: 'app-rule-media',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet],
  host: { class: 'rule-media' },
  template: `
    @if (image(); as src) {
      <span class="rule-photo" [class.rule-photo-signal]="isSignal()">
        <img [src]="src" [alt]="label()" loading="lazy" />
        @if (focus(); as spot) {
          <span class="rule-focus" [style.left.%]="spot[0]" [style.top.%]="spot[1]" [style.width.%]="spot[2] * 2" aria-hidden="true"></span>
        }
      </span>
    } @else if (pictureInputs(); as inputs) {
      <ng-container *ngComponentOutlet="pictureComponent; inputs: inputs" />
    }
  `,
})
export class RuleMedia {
  readonly picture = input<string | undefined>(undefined);
  readonly image = input<string | undefined>(undefined);
  readonly focus = input<RuleFocus | undefined>(undefined);
  readonly interactive = input(false);
  readonly label = input('');

  protected readonly pictureComponent = inject(RULES_SPORT).picture;
  protected readonly isSignal = computed(() => this.image()?.includes('/signals/') ?? false);
  protected readonly pictureInputs = computed(() => {
    const name = this.picture();
    if (!name) {
      return null;
    }
    return this.interactive() ? { name, label: this.label(), interactive: true } : { name, label: this.label() };
  });
}
