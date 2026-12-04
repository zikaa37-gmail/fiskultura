import { inject } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { map } from 'rxjs';

export const SIDENAV_IMPORTS = [MatSidenavContainer, MatSidenav, MatSidenavContent] as const;

export function wideScreen(query = '(min-width: 960px)') {
  const observer = inject(BreakpointObserver);
  return toSignal(observer.observe(query).pipe(map((state) => state.matches)), { initialValue: observer.isMatched(query) });
}
