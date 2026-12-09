import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { NotificationService } from '../../core/notification.service';
import { NEWS_CATEGORY_LABELS, NewsCategory, NewsItem, NewsPage, Organization, organizationLabel } from '../../core/content/content.model';
import { DeleteService } from '../../core/delete.service';
import { FilterChange, FilterField, ListFilters } from '../../shared/list-filters/list-filters';
import { ListHeader } from '../../shared/list-header/list-header';
import { NewsCard, NewsCardState } from '../../shared/news-card/news-card';
import { MenuOption } from '../../shared/options-menu/options-menu';
import { Icon } from '../../shared/icon/icon';
import { Pagination } from '../../shared/pagination/pagination';
import { ScrollArea } from '../../shared/scroll-area/scroll-area';
import { StatusTab, StatusTabs } from '../../shared/status-tabs/status-tabs';
import { aiBusy } from '../../core/http/busy';
import { SuggestionsStatusService } from '../../core/inbox/suggestions-status.service';
import { AdminNews, newsState, Page, socialState } from '../admin/admin.model';

const UMBRELLA_FILTER = 'sspfvs-mreza';
const STATUS_LABELS: Record<string, string> = { draft: 'Nacrti', published: 'Objavljene', scheduled: 'Zakazane' };
const QUERY_KEYS = ['status', 'period', 'kategorija', 'udruzenje', 'okrug', 'godina', 'mesec', 'pretraga'] as const;

const MONTHS = ['Januar', 'Februar', 'Mart', 'April', 'Maj', 'Jun', 'Jul', 'Avgust', 'Septembar', 'Oktobar', 'Novembar', 'Decembar'];

type NewsAction = 'view' | 'feature' | 'edit' | 'remove' | 'write';

interface NewsRow {
  news: NewsItem;
  admin: AdminNews | null;
  state: NewsCardState | null;
}

@Component({
  selector: 'app-news-list',
  imports: [RouterLink, BUTTON_IMPORTS, MatProgressBarModule, ListFilters, ListHeader, NewsCard, Pagination, ScrollArea, Icon, StatusTabs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './news-list.scss',
  template: `
    @if (admin()) {
      <app-status-tabs [tabs]="statusTabs()" [active]="adminStatus()" label="Vesti po stanju" />
      @if (adminStatus() === 'draft' && emptyDrafts()) {
        <div class="list-hint mb-3">
          <p class="small mb-2">Nacrta bez sažetka ili teksta: {{ emptyDrafts() }}. AI ih dopunjuje sam jednom na sat, a možete i odmah.</p>
          <button type="button" mat-stroked-button theme="tertiary" size="sm" (click)="writeEmpty()">Napiši tekst za prazne nacrte</button>
        </div>
      }
    }
    <app-list-filters [fields]="fields()" [values]="filters()" [emptySummary]="admin() ? 'Sve vesti' : 'Sve objave'" (filterChange)="setFilter($event)" (clearAll)="clearFilters()" />

    @if (isLoading()) {
      <mat-progress-bar mode="indeterminate" />
    }
    @if (hasError()) {
      <div class="empty-state">
        <h3>Objave trenutno nisu dostupne</h3>
        <p class="muted">Pokušaj ponovo za nekoliko minuta.</p>
      </div>
    } @else if (meta(); as info) {
      <app-list-header [label]="admin() ? 'Ukupno' : 'Pronađeno objava'" [count]="info.total" [page]="info.page" [lastPage]="info.last_page">
        @if (admin()) {
          <a mat-flat-button routerLink="/admin/vesti/nova"><app-icon name="plus" [size]="18" /> Nova vest</a>
        }
      </app-list-header>
      <app-scroll-area class="news-scroll" [label]="admin() ? 'Vesti' : 'Objave'" [fill]="true" [resetOn]="[info.page, filters()]">
        <div class="post-list">
          @for (row of rows(); track row.news.id) {
            <app-news-card
              [news]="row.news"
              [state]="row.state"
              [social]="row.admin?.social ? socialLabel(row.admin!.social!) : null"
              [shareButton]="!!row.admin && row.admin.is_visible && !row.admin.social"
              [menu]="row.admin ? menuFor(row.admin) : null"
              [editLink]="row.admin ? ['/admin/vesti', row.admin.id] : null"
              (changed)="reload()"
              [shareable]="!row.admin || row.admin.is_visible"
              (menuSelected)="row.admin && onAction(row.admin, $event)"
            />
          } @empty {
            <div class="empty-state">
              <h3>Nema objava za izabrane filtere</h3>
              <button type="button" mat-stroked-button (click)="clearFilters()">Poništi filtere</button>
            </div>
          }
        </div>
      </app-scroll-area>
      <app-pagination
        [page]="info.page"
        [lastPage]="info.last_page"
        [previousLabel]="admin() ? 'Prethodna strana' : 'Novije objave'"
        [nextLabel]="admin() ? 'Sledeća strana' : 'Starije objave'"
        (pageChange)="goToPage($event)"
      />
      @if (recentOnly() && info.page >= info.last_page) {
        <div class="archive-hint mb-4">
          <p class="muted small mb-2">Ovde su objave iz poslednja 3 meseca. Starije su u arhivi, sa pretragom po godini i mesecu.</p>
          <button type="button" mat-stroked-button theme="tertiary" (click)="setFilter({ key: 'period', value: 'arhiva' })">Otvori arhivu</button>
        </div>
      }
    }
  `,
})
export class NewsList {
  readonly admin = input(false);

  readonly #http = inject(HttpClient);
  readonly #router = inject(Router);
  readonly #notifications = inject(NotificationService);
  readonly #delete = inject(DeleteService);
  readonly #status = inject(SuggestionsStatusService);
  readonly #query = toSignal(inject(ActivatedRoute).queryParamMap);

  protected readonly filters = computed(() => {
    const query = this.#query();
    const values: Record<string, string> = {};
    for (const key of QUERY_KEYS) {
      values[key] = query?.get(key) ?? '';
    }
    if (!this.admin()) {
      values['status'] = '';
    }
    return values;
  });
  readonly #period = computed(() => {
    const filters = this.filters();
    const period = filters['period'];
    if (period === 'novije' || period === 'arhiva') {
      return period;
    }
    if (this.admin() || period === 'sve' || filters['godina'] || filters['mesec'] || filters['pretraga']) {
      return null;
    }
    return 'novije';
  });
  protected readonly recentOnly = computed(() => !this.admin() && this.#period() === 'novije');
  protected readonly adminStatus = computed(() => {
    const status = this.filters()['status'];
    return status === 'draft' || status === 'scheduled' ? status : 'published';
  });
  readonly #page = computed(() => Math.max(1, Number(this.#query()?.get('strana')) || 1));

  readonly #organizationsResource = httpResource<Organization[]>(() => `${API_URL}/organizations`);
  readonly #yearsResource = httpResource<number[]>(() => `${API_URL}/news/years`);

  protected readonly fields = computed<FilterField[]>(() => {
    const organizations = (this.#organizationsResource.hasValue() ? this.#organizationsResource.value() : [])
      .filter((organization) => (organization.news_count ?? 0) > 0)
      .sort((a, b) => organizationLabel(a).localeCompare(organizationLabel(b), 'sr'));
    const districts = [...new Set(organizations.map((item) => item.district).filter((district): district is string => !!district))].sort((a, b) => a.localeCompare(b, 'sr'));
    const years = this.#yearsResource.hasValue() ? this.#yearsResource.value() : [];
    const period: FilterField = this.admin()
      ? { key: 'period', label: 'Period', allLabel: 'Sve', options: [{ value: 'novije', label: 'Poslednja 3 meseca' }, { value: 'arhiva', label: 'Arhiva (starije)' }] }
      : { key: 'period', label: 'Period', allLabel: 'Poslednja 3 meseca', options: [{ value: 'arhiva', label: 'Arhiva (starije)' }, { value: 'sve', label: 'Sve objave' }] };
    const fields: FilterField[] = [
      period,
      { key: 'kategorija', label: 'Kategorija', options: (Object.keys(NEWS_CATEGORY_LABELS) as NewsCategory[]).map((value) => ({ value, label: NEWS_CATEGORY_LABELS[value] })) },
      {
        key: 'udruzenje',
        label: 'Izvor',
        allLabel: 'Svi izvori',
        options: [{ value: UMBRELLA_FILTER, label: 'SSPFVS i članice' }, ...organizations.map((item) => ({ value: item.slug, label: organizationLabel(item) }))],
      },
      { key: 'okrug', label: 'Okrug', allLabel: 'Svi okruzi', options: districts.map((district) => ({ value: district, label: district })) },
      { key: 'godina', label: 'Godina', allLabel: 'Sve godine', options: years.map((year) => ({ value: `${year}`, label: `${year}` })) },
      { key: 'mesec', label: 'Mesec', allLabel: 'Svi meseci', options: MONTHS.map((label, index) => ({ value: `${index + 1}`, label })) },
      { key: 'pretraga', label: 'Pretraga', type: 'search' },
    ];
    return fields;
  });

  readonly #resource = httpResource<NewsPage | Page<AdminNews>>(() => {
    const filters = this.filters();
    const organization = filters['udruzenje'];
    return {
      url: this.admin() ? `${API_URL}/admin/news/list` : `${API_URL}/news/list`,
      method: 'POST',
      body: {
        status: this.admin() ? this.adminStatus() : null,
        category: filters['kategorija'] || null,
        organization: organization && organization !== UMBRELLA_FILTER ? organization : null,
        umbrella: organization === UMBRELLA_FILTER ? 'sspfvs' : null,
        district: filters['okrug'] || null,
        year: filters['godina'] ? Number(filters['godina']) : null,
        month: filters['mesec'] ? Number(filters['mesec']) : null,
        period: this.#period(),
        search: filters['pretraga'] || null,
        page: this.#page(),
        per_page: this.admin() ? 25 : 12,
      },
    };
  });
  readonly #sync = effect(() => {
    if (this.admin() && this.#resource.hasValue()) {
      untracked(() => this.#status.refresh());
    }
  });

  protected readonly isLoading = this.#resource.isLoading;
  protected readonly hasError = computed(() => !!this.#resource.error());
  readonly #lastPage = linkedSignal<NewsPage | Page<AdminNews> | undefined, NewsPage | Page<AdminNews> | null>({
    source: () => (this.#resource.hasValue() ? this.#resource.value() : undefined),
    computation: (value, previous) => value ?? previous?.value ?? null,
  });
  protected readonly meta = computed(() => this.#lastPage()?.meta ?? null);
  readonly #counts = computed(() => ((this.#lastPage() as { counts?: Record<string, number> } | null)?.counts ?? {}));
  protected readonly emptyDrafts = computed(() => this.#counts()['empty_drafts'] ?? 0);
  protected readonly statusTabs = computed<StatusTab[]>(() => [
    { value: 'published', label: STATUS_LABELS['published'] },
    { value: 'draft', label: STATUS_LABELS['draft'], count: this.#status.drafts(), alert: true },
    { value: 'scheduled', label: STATUS_LABELS['scheduled'], count: this.#counts()['scheduled'] },
  ]);
  protected readonly rows = computed<NewsRow[]>(() => {
    const data = this.#lastPage()?.data ?? [];
    if (!this.admin()) {
      return (data as NewsItem[]).map((news) => ({ news, admin: null, state: null }));
    }
    return (data as AdminNews[]).map((item) => ({ news: toNewsItem(item), admin: item, state: newsState(item) }));
  });

  protected setFilter(change: FilterChange): void {
    this.#router.navigate([], { queryParams: { [change.key]: change.value || null, strana: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected goToPage(page: number): void {
    this.#navigate({ strana: page > 1 ? page : null });
  }

  protected clearFilters(): void {
    this.#router.navigate([], { queryParams: {} });
  }

  protected reload(): void {
    this.#resource.reload();
    this.#status.refresh();
  }

  protected socialLabel(social: NonNullable<AdminNews['social']>): NewsCardState {
    return socialState(social);
  }

  protected menuFor(item: AdminNews): MenuOption<NewsAction>[] {
    return [
      ...(item.is_visible ? [{ value: 'view' as const, label: 'Pogledaj', icon: 'eye' as const, link: ['/vesti', item.slug], newTab: true }] : []),
      { value: 'feature', label: item.featured ? 'Ukloni isticanje' : 'Istakni', icon: 'star' },
      { value: 'edit', label: 'Izmeni', icon: 'edit', link: ['/admin/vesti', item.id] },
      ...(item.status === 'draft' && (!item.summary || !item.body) ? [{ value: 'write' as const, label: 'Napiši tekst (AI)', icon: 'news' as const }] : []),
      { value: 'remove', label: 'Obriši', icon: 'trash', danger: true },
    ];
  }

  protected onAction(item: AdminNews, action: string): void {
    if (action === 'feature') {
      this.#toggleFeatured(item);
    } else if (action === 'remove') {
      this.#remove(item);
    } else if (action === 'write') {
      this.#write([item]);
    }
  }

  protected writeEmpty(): void {
    const rows = this.rows()
      .map((row) => row.admin)
      .filter((item): item is AdminNews => !!item && item.status === 'draft' && (!item.summary || !item.body));
    this.#write(rows);
  }

  #write(items: AdminNews[], done = 0): void {
    const [item, ...rest] = items;
    if (!item) {
      this.#notifications.show(done ? `Dopunjeno nacrta: ${done}. Pregledajte ih pre objave.` : 'Nema praznih nacrta na ovoj strani.');
      this.reload();
      this.#status.refresh();
      return;
    }
    this.#http.post<AdminNews>(`${API_URL}/admin/news/${item.id}/write`, {}, { context: aiBusy() }).subscribe({
      next: () => this.#write(rest, done + 1),
      error: (error) => {
        this.#notifications.show(apiErrorMessage(error));
        this.reload();
      },
    });
  }

  #toggleFeatured(item: AdminNews): void {
    this.#http.patch<AdminNews>(`${API_URL}/admin/news/${item.id}/featured`, { featured: !item.featured }).subscribe({
      next: (saved) => {
        this.#notifications.show(saved.featured ? 'Vest je istaknuta.' : 'Vest više nije istaknuta.');
        this.reload();
      },
      error: (error) => this.#notifications.show(apiErrorMessage(error)),
    });
  }

  #remove(item: AdminNews): void {
    this.#delete.confirmDelete(
      { title: 'Brisanje vesti', message: `Obrisati „${item.title}“? Ovo ne može da se vrati.`, url: `${API_URL}/admin/news/${item.id}`, success: 'Vest je obrisana.' },
      () => this.reload(),
    );
  }

  #navigate(queryParams: Record<string, string | number | null>): void {
    this.#router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }
}

function toNewsItem(item: AdminNews): NewsItem {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    summary: item.summary,
    category: item.category,
    featured: item.featured,
    cover_image: null,
    published_at: item.published_at,
    source: { url: item.source_url, type: item.source_type, published_at: item.source_published_at, extra: item.extra_sources ?? [] },
    organization: item.organization,
  };
}
