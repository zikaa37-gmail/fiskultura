import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { InboxService } from '../core/inbox/inbox.service';
import { Icon } from '../shared/icon/icon';
import { MailBadge } from '../shared/mail-badge/mail-badge';
import { SuggestionsBadge } from '../shared/suggestions-badge/suggestions-badge';
import { AccountMenu } from './account-menu';
import { AdminNavService } from './admin-nav.service';
import { ScriptToggle } from './script-toggle';
import { BUTTON_IMPORTS } from '../../theme/ui/button';
import { TOOLBAR_IMPORTS } from '../../theme/ui/toolbar';

@Component({
  selector: 'app-site-header',
  imports: [TOOLBAR_IMPORTS, BUTTON_IMPORTS, RouterLink, RouterLinkActive, Icon, AccountMenu, MailBadge, SuggestionsBadge, ScriptToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './site-header.scss',
  templateUrl: './site-header.html',
})
export class SiteHeader {
  protected readonly auth = inject(AuthService);
  protected readonly adminNav = inject(AdminNavService);
  protected readonly inbox = inject(InboxService);

  readonly #router = inject(Router);
  protected readonly url = toSignal(this.#router.events.pipe(filter((event) => event instanceof NavigationEnd), map(() => this.#router.url)), { initialValue: this.#router.url });
  protected readonly menuOpen = signal(false);
  protected readonly firstName = computed(() => (this.auth.currentUser()?.name ?? '').trim().split(/\s+/)[0] || 'Nalog');
  protected readonly navItems: { route: string; label: string; also?: string; members?: boolean }[] = [
    { route: '/vesti', label: 'Vesti' },
    { route: '/udruzenja', label: 'Udruženja' },
    { route: '/propisi', label: 'Propisi' },
    { route: '/ishodi', label: 'Ishodi', members: true },
    { route: '/pitanja', label: 'Pitanja', also: '/debate', members: true },
    { route: '/sportovi', label: 'Sportovi' },
    { route: '/aplikacije', label: 'Aplikacije' },
  ];

  protected toggleMenu(): void {
    this.adminNav.close();
    this.menuOpen.update((open) => !open);
  }

  protected toggleAdminMenu(): void {
    this.menuOpen.set(false);
    this.adminNav.toggle();
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }
}
