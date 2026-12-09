import { booleanAttribute, Directive, input } from '@angular/core';
import { MAT_CARD_CONFIG, MatCard } from '@angular/material/card';

export type CardAccent = 'none' | 'primary' | 'lime' | 'orange' | 'sky' | 'violet' | 'rose';
export type CardSize = 'sm' | 'md' | 'lg';
export type CardEdge = 'none' | 'left' | 'top';

@Directive({
  selector: 'mat-card',
  host: {
    class: 'app-card',
    '[class.app-card-sm]': "size() === 'sm'",
    '[class.app-card-lg]': "size() === 'lg'",
    '[class.app-card-tint]': 'tint()',
    '[class.app-card-edge-left]': "edge() === 'left'",
    '[class.app-card-edge-top]': "edge() === 'top'",
    '[class.accent-primary]': "accent() === 'primary'",
    '[class.accent-lime]': "accent() === 'lime'",
    '[class.accent-orange]': "accent() === 'orange'",
    '[class.accent-sky]': "accent() === 'sky'",
    '[class.accent-violet]': "accent() === 'violet'",
    '[class.accent-rose]': "accent() === 'rose'",
  },
})
export class AppCard {
  readonly accent = input<CardAccent>('none');
  readonly size = input<CardSize>('md');
  readonly tint = input(false, { transform: booleanAttribute });
  readonly edge = input<CardEdge>('none');
}

@Directive({
  selector: 'a[appCardLink], button[appCardLink]',
  host: { class: 'app-card-link' },
})
export class AppCardLink {}

export const CARD_IMPORTS = [MatCard, AppCard, AppCardLink] as const;

export const CARD_CONFIG = { provide: MAT_CARD_CONFIG, useValue: { appearance: 'outlined' } };
