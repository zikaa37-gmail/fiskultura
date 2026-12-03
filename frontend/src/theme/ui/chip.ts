import { Directive, input } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';

export type ChipTone = 'neutral' | 'muted' | 'ok' | 'warn' | 'danger';

@Directive({
  selector: 'mat-chip',
  host: {
    class: 'app-chip',
    '[class.chip-tone-neutral]': "tone() === 'neutral'",
    '[class.chip-tone-muted]': "tone() === 'muted'",
    '[class.chip-tone-ok]': "tone() === 'ok'",
    '[class.chip-tone-warn]': "tone() === 'warn'",
    '[class.chip-tone-danger]': "tone() === 'danger'",
  },
})
export class AppChip {
  readonly tone = input<ChipTone>('neutral');
}

export const CHIP_IMPORTS = [MatChipsModule, AppChip] as const;
