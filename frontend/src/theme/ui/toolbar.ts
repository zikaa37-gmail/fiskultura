import { Directive } from '@angular/core';
import { MatToolbar } from '@angular/material/toolbar';

@Directive({
  selector: 'mat-toolbar',
  host: { class: 'app-toolbar' },
})
export class AppToolbar {}

export const TOOLBAR_IMPORTS = [MatToolbar, AppToolbar] as const;
