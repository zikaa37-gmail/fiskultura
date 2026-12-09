import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { aiBusy } from '../../core/http/busy';
import { NotificationService } from '../../core/notification.service';
import { SuggestionsStatusService } from '../../core/inbox/suggestions-status.service';
import { NEWS_CATEGORY_LABELS, NewsCategory, formatDate } from '../../core/content/content.model';
import { FilterField, ListFilters } from '../../shared/list-filters/list-filters';
import { queryFilters } from '../../shared/list-filters/query-filters';
import { ListHeader } from '../../shared/list-header/list-header';
import { MenuOption, OptionsMenu } from '../../shared/options-menu/options-menu';
import { Pagination } from '../../shared/pagination/pagination';
import { StatusTab, StatusTabs } from '../../shared/status-tabs/status-tabs';
import { newsShare } from '../../shared/social-share/share-data';
import { SocialShareService } from '../../shared/social-share/social-share.service';
import { NewsSuggestion, SUGGESTION_ORIGIN_LABELS, SUGGESTION_STATUS_LABELS, SuggestionListStatus, SuggestionPage } from './sources.model';

type SuggestionAction = 'open' | 'dismiss' | 'restore' | 'redraft' | 'edit' | 'relevant' | 'irrelevant';

import { NewsEditDialogService } from './news-edit-dialog';
import { InfoTip } from '../../shared/info-tip/info-tip';
import { ConfirmService } from '../../shared/confirm-dialog/confirm-dialog';
import { CHIP_IMPORTS } from '../../../theme/ui/chip';
import { LIST_IMPORTS } from '../../../theme/ui/list';
@Component({
  selector: 'app-admin-suggestions',
  imports: [LIST_IMPORTS, CHIP_IMPORTS, MatProgressBarModule, BUTTON_IMPORTS, ListFilters, ListHeader, OptionsMenu, Pagination, StatusTabs, InfoTip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .suggestion-excerpt {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      overflow-wrap: anywhere;
    }

    .suggestion-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
    }

    .suggestions-intro {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
    }
    .suggestions-remote {
      margin-left: auto;
    }
    .suggestion-draft {
      overflow-wrap: anywhere;
    }
  `,
  template: `
    <div class="suggestions-intro mb-3">
      <span class="small muted">Kako rade predlozi</span>
      <app-info-tip label="Kako rade predlozi vesti">
        Nove objave sa sajtova i YouTube kanala organizacija stižu jednom dnevno, a udruženja bez naloga ih šalju preko forme „Pošalji objavu”. Za svaku je
        spreman nacrt vesti svojim rečima, sa linkom na izvor. „Napravi vest” otvara vest u prozoru: pregledaj je, pa sačuvaj kao nacrt ili odmah objavi.
        Izvore podešavaš na stranici Izvori organizacija.
      </app-info-tip>
      @if (remote(); as prod) {
        @if (prod.open) {
          <a class="inline-link small suggestions-remote" [href]="prod.url" target="_blank" rel="noopener" translate="no">Na produkciji čeka {{ prod.open }} →</a>
        }
      }
    </div>
    <app-status-tabs param="tab" [tabs]="tabs()" [active]="tab()" label="Predlozi po stanju" />
    <app-list-filters [fields]="fields()" [values]="filters.values()" emptySummary="Čekaju pregled" (filterChange)="change($event)" (clearAll)="filters.clear()" />
    <app-list-header [count]="meta()?.total ?? null" [page]="page()" [lastPage]="meta()?.last_page ?? null" />
    @if (resource.isLoading()) {
      <mat-progress-bar mode="indeterminate" />
    }
    <mat-list>
      @for (item of items(); track item.id) {
        <mat-list-item>
          <div class="admin-row-main">
            <span class="admin-row-meta">
              <mat-chip tone="muted">{{ originLabels[item.origin] }}</mat-chip>
              @if (item.category) {
                <mat-chip>{{ categoryLabels[item.category] }}</mat-chip>
              }
              @if (item.news?.status === 'draft') {
                <mat-chip tone="warn">Nacrt vesti</mat-chip>
              }
              @if (item.organization; as organization) {
                <span>{{ organization.name }}</span>
              } @else if (item.sender?.organization; as senderOrganization) {
                <span>{{ senderOrganization }}</span>
              }
              <span>· {{ date(item.published_on ?? item.created_at) }}</span>
              @if (item.host) {
                <span>· {{ item.host }}</span>
              }
            </span>
            @if (item.url) {
              <a class="post-title" [href]="item.url" target="_blank" rel="noopener">{{ item.title }}</a>
            } @else {
              <strong class="post-title">{{ item.title }}</strong>
            }
            @if (preview(item); as text) {
              <span class="small muted suggestion-excerpt suggestion-draft">{{ text }}</span>
            } @else if (item.draft_status === 'pending') {
              <span class="small muted">Nacrt vesti se priprema.</span>
            }
            @if (item.similar; as similar) {
              <span class="small"><mat-chip tone="warn">{{ similar.kind === 'news' ? 'Liči na vest' : 'Liči na predlog' }}</mat-chip> {{ similar.title }}</span>
            }
            @if (item.relevant === false && item.relevance_reason) {
              <span class="small"><mat-chip tone="warn">Nije za portal</mat-chip> {{ item.relevance_reason }}</span>
            }
            @if (item.sender; as sender) {
              <span class="small">Poslao/la: {{ sender.name }} · <a class="inline-link" [href]="'mailto:' + sender.email">{{ sender.email }}</a></span>
            }
            @if (item.status !== 'new' && item.reviewer) {
              <span class="small muted">{{ statusLabels[item.status] }}: {{ item.reviewer }}, {{ date(item.reviewed_at) }}</span>
            }
          </div>
          <div class="suggestion-actions">
            @if (item.status === 'new') {
              <button type="button" mat-flat-button size="sm" [disabled]="busy() === item.id" (click)="accept(item)">Napravi vest</button>
            } @else if (item.news; as news) {
              @if (news.status === 'draft') {
                <button type="button" mat-stroked-button theme="tertiary" size="sm" (click)="edit(news.id)">Izmeni</button>
                <button type="button" mat-flat-button size="sm" [disabled]="busy() === item.id" (click)="publish(item, news.id)">Objavi</button>
              } @else if (!news.on_social) {
                <button type="button" mat-flat-button size="sm" (click)="share(news)">Objavi na mreže</button>
              } @else {
                <button type="button" mat-stroked-button theme="tertiary" size="sm" (click)="edit(news.id)">Otvori vest</button>
              }
            }
            <app-options-menu [options]="menuFor(item)" [label]="'Opcije za: ' + item.title" (selected)="onAction(item, $event)" />
          </div>
        </mat-list-item>
      } @empty {
        @if (!resource.isLoading()) {
          <p class="muted">{{ status() === 'open' ? 'Nema novih predloga. Proverite ponovo sutra.' : 'Nema predloga za ovaj izbor.' }}</p>
        }
      }
    </mat-list>
    @if (meta(); as info) {
      <app-pagination [(page)]="page" [lastPage]="info.last_page" />
    }
  `,
})
export class AdminSuggestions {
  readonly #http = inject(HttpClient);
  readonly #notifications = inject(NotificationService);
  readonly #share = inject(SocialShareService);
  readonly #status = inject(SuggestionsStatusService);
  readonly #editor = inject(NewsEditDialogService);
  readonly #confirm = inject(ConfirmService);

  protected readonly originLabels = SUGGESTION_ORIGIN_LABELS;
  protected readonly statusLabels = SUGGESTION_STATUS_LABELS;
  protected readonly categoryLabels = NEWS_CATEGORY_LABELS;
  protected readonly filters = queryFilters(['tab', 'stanje', 'vrsta', 'izvor', 'pretraga']);
  protected readonly tab = computed(() => {
    const tab = this.filters.values()['tab'];
    return tab === 'nacrti' || tab === 'ostalo' ? tab : '';
  });
  protected readonly page = signal(1);
  protected readonly busy = signal<number | null>(null);
  protected readonly status = computed<SuggestionListStatus>(() => {
    const tab = this.tab();
    if (tab === 'nacrti') {
      return 'drafts';
    }
    if (tab === 'ostalo') {
      const stanje = this.filters.values()['stanje'];
      return stanje === 'irrelevant' || stanje === 'old' || stanje === 'dismissed' ? stanje : 'accepted';
    }
    return 'open';
  });

  protected readonly resource = httpResource<SuggestionPage>(() => {
    const { vrsta, izvor, pretraga } = this.filters.values();
    return {
      url: `${API_URL}/admin/news-suggestions/list`,
      method: 'POST',
      body: { status: this.status(), category: vrsta || null, origin: izvor || null, search: pretraga || null, page: this.page() },
    };
  });
  readonly #last = linkedSignal<SuggestionPage | undefined, SuggestionPage | null>({
    source: () => (this.resource.hasValue() ? this.resource.value() : undefined),
    computation: (value, previous) => value ?? previous?.value ?? null,
  });
  protected readonly remote = this.#status.remote;
  protected readonly items = computed(() => this.#last()?.data ?? []);
  readonly #sync = effect(() => {
    if (this.resource.hasValue()) {
      untracked(() => this.#status.refresh());
    }
  });
  protected readonly meta = computed(() => this.#last()?.meta ?? null);
  protected readonly fields = computed<FilterField[]>(() => {
    const counts = this.#last()?.counts ?? {};
    const stanje: FilterField[] =
      this.tab() === 'ostalo'
        ? [
            {
              key: 'stanje',
              label: 'Stanje',
              allLabel: `${SUGGESTION_STATUS_LABELS.accepted} (${counts.accepted ?? 0})`,
              options: (['irrelevant', 'old', 'dismissed'] as const).map((value) => ({ value, label: `${SUGGESTION_STATUS_LABELS[value]} (${counts[value] ?? 0})` })),
            },
          ]
        : [];
    return [
      ...stanje,
      {
        key: 'vrsta',
        label: 'Vrsta',
        allLabel: 'Sve vrste',
        options: (Object.entries(NEWS_CATEGORY_LABELS) as [NewsCategory, string][]).map(([value, label]) => ({ value, label })),
      },
      { key: 'izvor', label: 'Odakle', allLabel: 'Sve', options: Object.entries(SUGGESTION_ORIGIN_LABELS).map(([value, label]) => ({ value, label })) },
      { key: 'pretraga', label: 'Pretraga (naslov, opis)', type: 'search' },
    ];
  });

  protected readonly tabs = computed<StatusTab[]>(() => {
    return [
      { value: '', label: SUGGESTION_STATUS_LABELS.open, count: this.#status.suggestions(), alert: true },
      { value: 'nacrti', label: SUGGESTION_STATUS_LABELS.drafts, count: this.#status.drafts(), alert: true },
      { value: 'ostalo', label: 'Ostalo' },
    ];
  });

  protected date(value: string | null): string {
    return formatDate(value);
  }

  protected change(change: { key: string; value: string }): void {
    this.page.set(1);
    this.filters.set(change);
  }

  protected preview(item: NewsSuggestion): string | null {
    return item.news?.summary || item.draft?.summary || item.excerpt;
  }

  protected accept(item: NewsSuggestion): void {
    this.busy.set(item.id);
    const options = item.draft_status === 'ready' ? {} : { context: aiBusy() };
    this.#http.post<{ news_id: number }>(`${API_URL}/admin/news-suggestions/${item.id}/accept`, {}, options).subscribe({
      next: ({ news_id }) => {
        this.busy.set(null);
        this.resource.reload();
        this.#status.refresh();
        this.edit(news_id);
      },
      error: (error) => {
        this.busy.set(null);
        this.#notifications.show(apiErrorMessage(error));
      },
    });
  }

  protected edit(id: number): void {
    this.#editor.open(id).subscribe((saved) => saved && this.resource.reload());
  }

  protected share(news: NonNullable<NewsSuggestion['news']>): void {
    this.#share.open(newsShare(news)).subscribe((post) => post && this.resource.reload());
  }

  protected publish(item: NewsSuggestion, newsId: number): void {
    this.busy.set(item.id);
    this.#http.patch(`${API_URL}/admin/news/${newsId}/publish`, {}).subscribe({
      next: () => {
        this.busy.set(null);
        this.#notifications.show('Vest je objavljena. Sada je možete objaviti i na mrežama.');
        this.resource.reload();
        this.#status.refresh();
      },
      error: (error) => {
        this.busy.set(null);
        this.#notifications.show(apiErrorMessage(error));
      },
    });
  }

  protected menuFor(item: NewsSuggestion): MenuOption<SuggestionAction>[] {
    const options: MenuOption<SuggestionAction>[] = [];
    if (item.url) {
      options.push({ value: 'open', label: 'Otvori izvor', icon: 'external', href: item.url });
    }
    if (item.news) {
      options.push({ value: 'edit', label: 'Izmeni vest', icon: 'edit' });
    }
    if (item.status === 'new') {
      options.push({ value: 'redraft', label: 'Napiši nacrt ponovo', icon: 'news' });
      options.push(
        item.relevant === false
          ? { value: 'relevant', label: 'Ipak je za portal', icon: 'check-circle' }
          : { value: 'irrelevant', label: 'Nije za portal', icon: 'ban' },
      );
      options.push({ value: 'dismiss', label: 'Odbaci', icon: 'x-circle', dividerBefore: true });
    } else if (item.news?.status === 'draft') {
      options.push({ value: 'dismiss', label: 'Odbaci', icon: 'x-circle', dividerBefore: true });
    } else if (!item.news) {
      options.push({ value: 'restore', label: 'Vrati u red', icon: 'arrow-left' });
    }
    return options;
  }

  protected onAction(item: NewsSuggestion, action: SuggestionAction): void {
    if (action === 'edit' && item.news) {
      this.edit(item.news.id);
      return;
    }
    if (action === 'relevant' || action === 'irrelevant') {
      this.#http.patch<NewsSuggestion>(`${API_URL}/admin/news-suggestions/${item.id}`, { relevant: action === 'relevant' }).subscribe({
        next: () => {
          this.#notifications.show(action === 'relevant' ? 'Predlog je vraćen u red za obradu.' : 'Predlog je sklonjen među one koji nisu za portal.');
          this.resource.reload();
          this.#status.refresh();
        },
        error: (error) => this.#notifications.show(apiErrorMessage(error)),
      });
      return;
    }
    if (action === 'redraft') {
      this.#http.post<NewsSuggestion>(`${API_URL}/admin/news-suggestions/${item.id}/redraft`, {}, { context: aiBusy() }).subscribe({
        next: (updated) => {
          this.#notifications.show(updated.draft_status === 'ready' ? 'Nacrt je napisan ponovo.' : updated.draft_error || 'AI nije dostupan, nacrt je napravljen iz izvora.');
          this.resource.reload();
          this.#status.refresh();
        },
        error: (error) => this.#notifications.show(apiErrorMessage(error)),
      });
      return;
    }
    if (action === 'dismiss') {
      const draft = item.news?.status === 'draft';
      this.#confirm
        .confirm({
          title: draft ? 'Odbaciti nacrt?' : 'Odbaciti predlog?',
          message: draft ? `Nacrt vesti „${item.title}“ se briše, a predlog ide među odbačene. Kasnije ga možeš vratiti u red.` : `Predlog „${item.title}“ ide među odbačene. Kasnije ga možeš vratiti u red.`,
          confirmLabel: 'Odbaci',
        })
        .subscribe((confirmed) => confirmed && this.#review(item, 'dismissed'));
      return;
    }
    if (action === 'restore') {
      this.#review(item, 'new');
    }
  }

  #review(item: NewsSuggestion, status: 'dismissed' | 'new'): void {
    this.#http.patch<NewsSuggestion>(`${API_URL}/admin/news-suggestions/${item.id}`, { status }).subscribe({
      next: () => {
        this.#notifications.show(status === 'dismissed' ? 'Predlog je odbačen.' : 'Predlog je vraćen u red.');
        this.resource.reload();
        this.#status.refresh();
      },
      error: (error) => this.#notifications.show(apiErrorMessage(error)),
    });
  }
}
