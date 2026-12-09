import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { AuthService } from '../../core/auth/auth.service';
import { formatDate, NEWS_CATEGORY_LABELS, NewsItem, organizationLabel, SOURCE_TYPE_LABELS } from '../../core/content/content.model';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { NotificationService } from '../../core/notification.service';
import { Icon } from '../icon/icon';
import { NewsDialogService } from '../news-dialog/news-dialog';
import { MenuOption, OptionsMenu } from '../options-menu/options-menu';
import { newsShare } from '../social-share/share-data';
import { SocialShareService } from '../social-share/social-share.service';
import { CHIP_IMPORTS } from '../../../theme/ui/chip';
import { CARD_IMPORTS } from '../../../theme/ui/card';

export interface NewsCardState {
  label: string;
  tone: 'ok' | 'muted' | 'warn';
}

@Component({
  selector: 'app-news-card',
  imports: [CARD_IMPORTS, CHIP_IMPORTS, RouterLink, BUTTON_IMPORTS, Icon, OptionsMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './news-card.scss',
  template: `
    @let item = news();
    <mat-card class="post" [class.post-featured]="item.featured">
      <div class="post-head">
        <span class="post-meta">
          @if (state(); as current) {
            <mat-chip [tone]="current.tone">{{ current.label }}</mat-chip>
          }
          @if (social(); as current) {
            <mat-chip [tone]="current.tone">{{ current.label }}</mat-chip>
          }
          @if (item.featured) {
            <span class="featured-label"><app-icon name="star" [size]="14" /> Istaknuto</span>
          }
          @if (date()) {
            <span>{{ date() }}</span>
          }
          <span class="post-category">{{ categoryLabels[item.category] }}</span>
        </span>
        @if (options().length) {
          <app-options-menu [options]="options()" [label]="'Opcije za: ' + item.title" (selected)="select($event)" />
        }
      </div>
      @if (editLink(); as link) {
        <h3><a class="post-title" [routerLink]="link">{{ item.title }}</a></h3>
      } @else {
        <h3><a class="post-title" [attr.href]="'/vesti/' + item.slug" (click)="open($event)">{{ item.title }}</a></h3>
      }
      <p class="muted">{{ item.summary }}</p>
      <div class="source-row">
        @if (item.organization; as organization) {
          <a class="source-chip" [routerLink]="['/udruzenja', organization.slug]" [title]="organization.name">{{ label(organization) }}</a>
        }
        @if (item.source.url; as url) {
          <a class="inline-link small" [href]="url" target="_blank" rel="noopener">
            Preuzeto sa: {{ item.source.type ? sourceLabels[item.source.type] : 'izvor' }} →
          </a>
        }
        @if (shareButton()) {
          <button type="button" mat-stroked-button theme="tertiary" size="sm" (click)="share()">Objavi na mreže</button>
        }
        @if (item.featured && auth.isEditor() && !menu()) {
          <button type="button" mat-button theme="tertiary" [disabled]="busy()" (click)="unfeature()">Ukloni isticanje</button>
        }
      </div>
    </mat-card>
  `,
})
export class NewsCard {
  readonly news = input.required<NewsItem>();
  readonly state = input<NewsCardState | null>(null);
  readonly social = input<NewsCardState | null>(null);
  readonly shareButton = input(false);
  readonly menu = input<MenuOption[] | null>(null);
  readonly shareable = input(true);
  readonly editLink = input<(string | number)[] | null>(null);
  readonly changed = output<void>();
  readonly menuSelected = output<string>();

  protected readonly auth = inject(AuthService);
  readonly #http = inject(HttpClient);
  readonly #notifications = inject(NotificationService);
  readonly #dialog = inject(NewsDialogService);
  readonly #share = inject(SocialShareService);

  protected readonly options = computed(() => [...(this.menu() ?? []), ...(this.shareable() ? this.#share.options(!!this.menu()) : [])]);

  protected readonly categoryLabels = NEWS_CATEGORY_LABELS;
  protected readonly sourceLabels = SOURCE_TYPE_LABELS;
  protected readonly label = organizationLabel;
  protected readonly date = computed(() => formatDate(this.news().source.published_at ?? this.news().published_at));
  protected readonly busy = signal(false);

  protected select(action: string): void {
    if (!this.#share.handle(action, newsShare(this.news()))) {
      this.menuSelected.emit(action);
    }
  }

  protected share(): void {
    this.#share.open(newsShare(this.news())).subscribe((post) => post && this.changed.emit());
  }

  protected open(event: MouseEvent): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    this.#dialog.open(this.news().slug);
  }

  protected unfeature(): void {
    this.busy.set(true);
    this.#http.patch(`${API_URL}/admin/news/${this.news().id}/featured`, { featured: false }).subscribe({
      next: () => {
        this.#notifications.show('Vest više nije istaknuta.');
        this.busy.set(false);
        this.changed.emit();
      },
      error: (error) => {
        this.#notifications.show(apiErrorMessage(error));
        this.busy.set(false);
      },
    });
  }
}
