import { inject, Injectable, Injector } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { GateContent, GateSection, MEMBERS_GATE } from '../../content/members-gate';
import { SeoService } from './seo.service';

@Injectable()
export class SeoTitleStrategy extends TitleStrategy {
  readonly #seo = inject(SeoService);
  readonly #injector = inject(Injector);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const gate = this.#injector.get(AuthService).isAuthenticated() ? null : this.#gate(snapshot.root);
    const path = snapshot.url.split(/[?#]/)[0].replace(/\/$/, '');
    if (gate && path !== gate.path) {
      this.#seo.set({ title: gate.title, description: gate.intro, path: gate.path });
      return;
    }
    this.#seo.applyRoute(snapshot.root, snapshot.url);
  }

  #gate(route: ActivatedRouteSnapshot | null): GateContent | null {
    while (route) {
      const section = route.routeConfig?.data?.['gate'] as GateSection | undefined;
      if (section) {
        return MEMBERS_GATE[section];
      }
      route = route.firstChild;
    }
    return null;
  }
}
