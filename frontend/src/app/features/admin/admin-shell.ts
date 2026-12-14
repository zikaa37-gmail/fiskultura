import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IsActiveMatchOptions, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { MailboxStatusService } from '../../core/inbox/mailbox-status.service';
import { SuggestionsStatusService } from '../../core/inbox/suggestions-status.service';
import { AdminNavService } from '../../layout/admin-nav.service';
import { Icon, IconName } from '../../shared/icon/icon';
import { SIDENAV_IMPORTS, wideScreen } from '../../../theme/ui/sidenav';

interface AdminLink {
  route: string;
  label: string;
  icon: IconName;
  exact?: boolean;
  editorOnly?: boolean;
  adminOnly?: boolean;
  mail?: boolean;
  suggestions?: boolean;
  drafts?: boolean;
}

type AdminSection = 'daily' | 'manage';

interface AdminGroup {
  title: string;
  section: AdminSection;
  adminOnly?: boolean;
  links: AdminLink[];
}

@Component({
  selector: 'app-admin-shell',
  imports: [SIDENAV_IMPORTS, RouterLink, RouterLinkActive, RouterOutlet, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './admin-shell.scss',
  host: { '(document:keydown.escape)': 'adminNav.close()' },
  template: `
    <section class="section admin admin-section">
      <h1 class="visually-hidden">Admin</h1>
      <div class="container">
        <mat-sidenav-container class="admin-layout" [hasBackdrop]="!wide()">
          <mat-sidenav
            class="admin-nav"
            [mode]="wide() ? 'side' : 'over'"
            [opened]="wide() || adminNav.open()"
            [disableClose]="wide()"
            [fixedInViewport]="!wide()"
            [fixedTopGap]="61"
            [autoFocus]="false"
            (closedStart)="adminNav.close()"
          >
            <nav aria-label="Admin meni" class="admin-nav-inner">
              @if (hasSections()) {
                <div class="admin-nav-tabs" role="tablist" aria-label="Deo menija">
                  @for (tab of sections; track tab.value) {
                    <button
                      type="button"
                      role="tab"
                      class="admin-nav-tab"
                      [class.admin-nav-tab-active]="section() === tab.value"
                      [attr.aria-selected]="section() === tab.value"
                      (click)="section.set(tab.value)"
                    >
                      {{ tab.label }}
                      @if (section() !== tab.value && pending()[tab.value]) {
                        <span class="admin-nav-tab-dot" aria-label="Ima novog"></span>
                      }
                    </button>
                  }
                </div>
              }
              @for (group of shownGroups(); track group.title) {
                <div class="admin-nav-group">
                  <p class="admin-nav-title">{{ group.title }}</p>
                  <div class="admin-nav-links">
                    @for (link of group.links; track link.route) {
                      <a
                        class="admin-nav-link"
                        [routerLink]="link.route"
                        routerLinkActive="admin-nav-active"
                        ariaCurrentWhenActive="page"
                        [routerLinkActiveOptions]="link.exact ? exactPath : subsetPath"
                        (click)="adminNav.close()"
                      >
                        <app-icon [name]="link.icon" [size]="20" />
                        <span>{{ link.label }}</span>
                        @if (link.mail && mailbox.unread()) {
                          <span class="admin-nav-count" [attr.aria-label]="'nepročitanih: ' + mailbox.unread()">{{ mailbox.unread() }}</span>
                        }
                        @if (link.suggestions && suggestions.suggestions()) {
                          <span class="admin-nav-count" [attr.aria-label]="'za obradu: ' + suggestions.suggestions()">{{ suggestions.suggestions() }}</span>
                        }
                        @if (link.drafts && suggestions.drafts()) {
                          <span class="admin-nav-count" [attr.aria-label]="'nacrta: ' + suggestions.drafts()">{{ suggestions.drafts() }}</span>
                        }
                      </a>
                    }
                  </div>
                </div>
              }
            </nav>
          </mat-sidenav>
          <mat-sidenav-content class="admin-content">
            <router-outlet />
          </mat-sidenav-content>
        </mat-sidenav-container>
      </div>
    </section>
  `,
})
export class AdminShell {
  readonly #auth = inject(AuthService);
  protected readonly adminNav = inject(AdminNavService);
  protected readonly wide = wideScreen();
  protected readonly exactPath: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };
  protected readonly subsetPath: IsActiveMatchOptions = { paths: 'subset', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };
  readonly #groups: AdminGroup[] = [
    {
      title: 'Vesti',
      section: 'daily',
      links: [
        { route: 'vesti', label: 'Vesti', icon: 'news', editorOnly: true, drafts: true },
        { route: 'predlozi', label: 'Predlozi vesti', icon: 'checklist', editorOnly: true, suggestions: true },
        { route: 'obavestenja', label: 'Obaveštenja', icon: 'mail', adminOnly: true },
      ],
    },
    {
      title: 'Sadržaj',
      section: 'daily',
      links: [
        { route: 'pitanja', label: 'Pitanja', icon: 'help' },
        { route: 'debate', label: 'Stručne debate', icon: 'people', editorOnly: true },
        { route: 'tekstovi', label: 'Priče kolega', icon: 'edit' },
      ],
    },
    {
      title: 'Podaci portala',
      section: 'manage',
      links: [
        { route: 'udruzenja', label: 'Udruženja', icon: 'globe', editorOnly: true },
        { route: 'izvori', label: 'Izvori organizacija', icon: 'link', editorOnly: true },
        { route: 'propisi', label: 'Propisi', icon: 'book', editorOnly: true },
        { route: 'infrastruktura', label: 'Infrastruktura škola', icon: 'checklist', editorOnly: true },
        { route: 'drustvene-mreze', label: 'Društvene mreže', icon: 'instagram', editorOnly: true },
      ],
    },
    {
      title: 'Korisnici',
      section: 'manage',
      links: [
        { route: 'korisnici', label: 'Korisnici', icon: 'user', editorOnly: true },
        { route: 'moderatori', label: 'Moderatori', icon: 'people', adminOnly: true },
        { route: 'clanstvo', label: 'Članstvo', icon: 'people', adminOnly: true },
      ],
    },
    {
      title: 'Pošta i alati',
      section: 'manage',
      adminOnly: true,
      links: [
        { route: 'posta', label: 'Pošta (admin@)', icon: 'mail', mail: true },
        { route: 'poslovi', label: 'Ručni i AI poslovi', icon: 'settings' },
      ],
    },
  ];

  protected readonly sections: { value: AdminSection; label: string }[] = [
    { value: 'daily', label: 'Svakodnevno' },
    { value: 'manage', label: 'Podešavanja' },
  ];

  readonly #router = inject(Router);
  protected readonly section = signal<AdminSection>(this.#sectionOf(this.#router.url));

  protected readonly mailbox = inject(MailboxStatusService);
  protected readonly suggestions = inject(SuggestionsStatusService);

  constructor() {
    this.#router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => this.section.set(this.#sectionOf(event.urlAfterRedirects)));
    this.adminNav.available.set(true);
    inject(DestroyRef).onDestroy(() => {
      this.adminNav.available.set(false);
      this.adminNav.close();
    });
  }

  protected readonly visibleGroups = computed(() =>
    this.#groups
      .filter((group) => !group.adminOnly || this.#auth.isAdmin())
      .map((group) => ({
        ...group,
        links: group.links.filter((link) => (!link.editorOnly || this.#auth.isEditor()) && (!link.adminOnly || this.#auth.isAdmin())),
      }))
      .filter((group) => group.links.length),
  );

  protected readonly hasSections = computed(() => new Set(this.visibleGroups().map((group) => group.section)).size > 1);

  protected readonly shownGroups = computed(() =>
    this.hasSections() ? this.visibleGroups().filter((group) => group.section === this.section()) : this.visibleGroups(),
  );

  protected readonly pending = computed<Record<AdminSection, boolean>>(() => {
    const editor = this.#auth.isEditor();
    const admin = this.#auth.isAdmin();
    return {
      daily: editor && (this.suggestions.suggestions() > 0 || this.suggestions.drafts() > 0),
      manage: admin && this.mailbox.unread() > 0,
    };
  });

  #sectionOf(url: string): AdminSection {
    const segment = url.split(/[?#]/)[0].split('/')[2] ?? '';
    return this.#groups.find((group) => group.links.some((link) => link.route === segment))?.section ?? 'daily';
  }
}
