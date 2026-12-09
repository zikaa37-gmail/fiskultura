import { booleanAttribute, Directive, input } from '@angular/core';
import { MatList, MatListItem, MatNavList } from '@angular/material/list';

export type ListVariant = 'cards' | 'divided';
export type ListItemLayout = 'stack' | 'split' | 'auto';
export type ListItemEdge = 'none' | 'primary' | 'warn';

@Directive({
  selector: 'mat-list, mat-nav-list',
  host: {
    class: 'app-list',
    '[class.app-list-cards]': "variant() === 'cards'",
    '[class.app-list-divided]': "variant() === 'divided'",
  },
})
export class AppList {
  readonly variant = input<ListVariant>('cards');
}

@Directive({
  selector: 'mat-list-item, a[mat-list-item], button[mat-list-item]',
  host: {
    class: 'app-list-item',
    '[class.app-list-item-split]': "layout() === 'split'",
    '[class.app-list-item-auto]': "layout() === 'auto'",
    '[class.app-list-item-edge-primary]': "edge() === 'primary'",
    '[class.app-list-item-edge-warn]': "edge() === 'warn'",
    '[class.app-list-item-flush]': 'flush()',
    '[class.app-list-item-hoverable]': 'hoverable()',
  },
})
export class AppListItem {
  readonly layout = input<ListItemLayout>('auto');
  readonly edge = input<ListItemEdge>('none');
  readonly flush = input(false, { transform: booleanAttribute });
  readonly hoverable = input(false, { transform: booleanAttribute });
}

export const LIST_IMPORTS = [MatList, MatNavList, MatListItem, AppList, AppListItem] as const;
