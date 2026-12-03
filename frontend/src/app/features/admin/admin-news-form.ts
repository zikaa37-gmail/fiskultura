import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { TOGGLE_IMPORTS } from '../../../theme/ui/toggle';
import { toSignal } from '@angular/core/rxjs-interop';
import { InfoTip } from '../../shared/info-tip/info-tip';
import { FieldLabel } from '../../shared/field-label/field-label';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { aiBusy } from '../../core/http/busy';
import { NotificationService } from '../../core/notification.service';
import { SuggestionsStatusService } from '../../core/inbox/suggestions-status.service';
import { formatDateTime, NEWS_CATEGORY_LABELS, NewsCategory, organizationLabel, SOURCE_TYPE_LABELS, SourceType } from '../../core/content/content.model';
import { DISTRICTS } from '../../content/districts';
import { AdminNews, AdminNewsPayload, AdminOrganization, AUDIENCE_LEVEL_LABELS, AudienceLevel, newsState } from './admin.model';
import { CHIP_IMPORTS } from '../../../theme/ui/chip';

@Component({
  selector: 'app-admin-news-form',
  imports: [CHIP_IMPORTS, ReactiveFormsModule, RouterLink, BUTTON_IMPORTS, FORM_FIELD_IMPORTS, MatInputModule, MatProgressBarModule, MatSelectModule, TOGGLE_IMPORTS, InfoTip, FieldLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!embedded()) {
      <a class="inline-link small" routerLink="/admin/vesti">← Sve vesti</a>
    }
    @if (isEdit() && resource.isLoading()) {
      <mat-progress-bar mode="indeterminate" />
    }
    <form class="admin-form" [class.admin-form-embedded]="embedded()" [formGroup]="form" (ngSubmit)="save()">
      <div class="admin-form-head">
        @if (!embedded()) {
          <h2>{{ isEdit() ? 'Izmena vesti' : 'Nova vest' }}</h2>
        }
        @if (loaded(); as item) {
          @let state = stateOf(item);
          <mat-chip [tone]="state.tone">{{ state.label }}</mat-chip>
          @if (item.is_visible) {
            <a class="inline-link small" [routerLink]="['/vesti', item.slug]" target="_blank">Pogledaj na sajtu →</a>
          }
        }
      </div>

      @if (canWrite()) {
        <div class="toggle-row mb-3">
          <button type="button" mat-stroked-button size="sm" (click)="write()">Napiši tekst (AI)</button>
          <app-info-tip label="Objašnjenje: Napiši tekst (AI)">Vesti fali sažetak ili tekst. AI ih piše iz izvora svojim rečima; ono što je već napisano ne menja.</app-info-tip>
        </div>
      }
      <app-field-label for="news-title" text="Naslov" [required]="true" />
      <mat-form-field subscriptSizing="dynamic" appearance="outline" class="mb-3">
        <input matInput id="news-title" formControlName="title" maxlength="255" />
      </mat-form-field>
      <app-field-label for="news-summary" text="Sažetak" [required]="true" info="Svojim rečima, 1–3 rečenice. Prikazuje se u listi i ispod naslova." />
      <mat-form-field subscriptSizing="dynamic" appearance="outline" class="mb-3">
        <textarea matInput id="news-summary" formControlName="summary" rows="3" maxlength="1000"></textarea>
      </mat-form-field>
      <app-field-label for="news-body" text="Tekst" info="Nije obavezno. Za prenete objave dovoljan je sažetak i link na izvor — ne kopirati tuđi tekst." />
      <mat-form-field subscriptSizing="dynamic" appearance="outline" class="mb-3">
        <textarea matInput id="news-body" formControlName="body" rows="10"></textarea>
      </mat-form-field>

      <div class="form-row mb-3">
        <div>
          <app-field-label for="news-category" text="Kategorija" [required]="true" />
          <mat-form-field subscriptSizing="dynamic" appearance="outline">
            <mat-select id="news-category" formControlName="category">
              @for (option of categories; track option) {
                <mat-option [value]="option">{{ categoryLabels[option] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
        <div>
          <app-field-label for="news-level" text="Za škole" [info]="serviceNote()" />
          <mat-form-field subscriptSizing="dynamic" appearance="outline">
            <mat-select id="news-level" formControlName="audience_level" placeholder="Ne šalje se školama">
              <mat-option [value]="null">— ne šalje se školama —</mat-option>
              @for (option of audienceLevels; track option[0]) {
                <mat-option [value]="option[0]">{{ option[1] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
        <div>
          <app-field-label for="news-district" text="Okrug" />
          <mat-form-field subscriptSizing="dynamic" appearance="outline">
            <mat-select id="news-district" formControlName="audience_district" placeholder="Cela Srbija">
              <mat-option [value]="null">Cela Srbija</mat-option>
              @for (district of districts; track district) {
                <mat-option [value]="district">{{ district }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
      </div>

      <app-field-label for="news-organization" text="Organizacija" info="Odakle je informacija. Vest se prikazuje i među objavama te organizacije." />
      <mat-form-field subscriptSizing="dynamic" appearance="outline" class="mb-4">
        <mat-select id="news-organization" formControlName="organization_id" placeholder="Bez organizacije">
          <mat-option [value]="null">— bez organizacije —</mat-option>
          @for (item of organizations(); track item.id) {
            <mat-option [value]="item.id">{{ label(item) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>

      <fieldset class="admin-fieldset">
        <legend>Izvor</legend>
        <app-field-label for="news-source-url" text="Link na original" />
        <mat-form-field subscriptSizing="dynamic" appearance="outline" class="mb-3">
          <input matInput id="news-source-url" formControlName="source_url" type="url" placeholder="https://..." />
        </mat-form-field>
        <div class="form-row">
          <div>
            <app-field-label for="news-source-type" text="Preuzeto sa" />
            <mat-form-field subscriptSizing="dynamic" appearance="outline">
              <mat-select id="news-source-type" formControlName="source_type" placeholder="Nije izabrano">
                <mat-option [value]="null">—</mat-option>
                @for (option of sourceTypes; track option) {
                  <mat-option [value]="option">{{ sourceLabels[option] }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>
          <div>
            <app-field-label for="news-source-date" text="Datum objave na izvoru" [required]="!!form.controls.source_url.value" info="Dan kad je vest objavljena na sajtu izvora. Po ovom datumu se vesti ređaju na portalu, ne po danu kad smo je mi objavili." />
            <mat-form-field subscriptSizing="dynamic" appearance="outline">
              <input matInput id="news-source-date" formControlName="source_published_at" type="date" />
            </mat-form-field>
          </div>
        </div>
      </fieldset>

      <fieldset class="admin-fieldset">
        <legend>Objavljivanje</legend>
        <div class="publish-toggles mb-4">
          <div class="toggle-row">
            <mat-slide-toggle formControlName="published">Objavljeno</mat-slide-toggle>
            <app-info-tip label="Objašnjenje: Objavljeno">{{ publishedNote() }}</app-info-tip>
          </div>
          <div class="toggle-row">
            <mat-slide-toggle formControlName="featured">Istaknuta vest</mat-slide-toggle>
            <app-info-tip label="Objašnjenje: Istaknuta vest">Stoji na vrhu liste vesti i na naslovnoj dok je ne isključiš.</app-info-tip>
          </div>
        </div>
        <app-field-label for="news-slug" text="Adresa (slug)" info="Nije obavezno. Pravi se iz naslova; menjati samo ako je potrebno." />
        <mat-form-field subscriptSizing="dynamic" appearance="outline">
          <input matInput id="news-slug" formControlName="slug" />
        </mat-form-field>
      </fieldset>

      @if (error(); as message) {
        <p class="form-error" role="alert">{{ message }}</p>
      }
      @if (!embedded()) {
        <div class="admin-form-actions">
          <button type="submit" mat-flat-button [disabled]="busy()">Sačuvaj</button>
          <a mat-button routerLink="/admin/vesti">Otkaži</a>
        </div>
      }
    </form>
  `,
})
export class AdminNewsForm {
  readonly id = input<string>();
  readonly embedded = input(false);
  readonly saved = output<AdminNews>();

  readonly #http = inject(HttpClient);
  readonly #router = inject(Router);
  readonly #notifications = inject(NotificationService);
  readonly #status = inject(SuggestionsStatusService);

  protected readonly categoryLabels = NEWS_CATEGORY_LABELS;
  protected readonly audienceLevels = Object.entries(AUDIENCE_LEVEL_LABELS) as [AudienceLevel, string][];
  protected readonly districts = DISTRICTS;
  protected readonly categories = Object.keys(NEWS_CATEGORY_LABELS) as NewsCategory[];
  protected readonly sourceLabels = SOURCE_TYPE_LABELS;
  protected readonly sourceTypes = Object.keys(SOURCE_TYPE_LABELS) as SourceType[];
  protected readonly label = organizationLabel;
  protected readonly stateOf = newsState;

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly resource = httpResource<AdminNews>(() => (this.id() ? `${API_URL}/admin/news/${this.id()}` : undefined));
  protected readonly serviceNote = computed(() => {
    const item = this.resource.hasValue() ? this.resource.value() : null;
    if (item?.service_queued_at) {
      return `Poslato kao servisna informacija ${formatDateTime(item.service_queued_at)} (kolegama i školama sa mejlom).`;
    }
    return 'Takmičenja, seminari i konkursi se posle objave odmah šalju kolegama i školama izabranog nivoa i okruga. Bez izbora „Za škole” ide samo kolegama.';
  });
  protected readonly loaded = computed(() => (this.resource.hasValue() ? this.resource.value() : null));
  protected readonly canWrite = computed(() => {
    const item = this.loaded();
    return !!item && item.status === 'draft' && (!item.summary?.trim() || !item.body?.trim());
  });
  readonly #organizationsResource = httpResource<AdminOrganization[]>(() => `${API_URL}/admin/organizations`);
  protected readonly organizations = computed(() =>
    (this.#organizationsResource.hasValue() ? this.#organizationsResource.value() : []).slice().sort((a, b) => this.label(a).localeCompare(this.label(b), 'sr')),
  );

  readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    title: ['', Validators.required],
    summary: ['', Validators.required],
    body: [''],
    category: ['vest' as NewsCategory, Validators.required],
    audience_level: [null as AudienceLevel | null],
    audience_district: [null as string | null],
    organization_id: [null as number | null],
    source_url: [''],
    source_type: [null as SourceType | null],
    source_published_at: [''],
    published: [false],
    featured: [false],
    slug: [''],
  });

  readonly #published = toSignal(this.form.controls.published.valueChanges, { initialValue: false });
  protected readonly publishedNote = computed(() => {
    const at = this.loaded()?.published_at;
    if (!this.#published()) {
      return at ? `Skinuto sa sajta. Prvi put objavljeno ${formatDateTime(at)}.` : 'Nacrt: vest se ne vidi na sajtu. Vreme objave se upisuje samo kad uključiš.';
    }
    return at && this.loaded()?.status === 'published' ? `Objavljeno ${formatDateTime(at)}.` : 'Biće objavljeno čim sačuvaš.';
  });

  constructor() {
    effect(() => {
      const item = this.loaded();
      if (item) {
        this.form.reset({
          title: item.title,
          summary: item.summary,
          body: item.body ?? '',
          category: item.category,
          audience_level: item.audience_level,
          audience_district: item.audience_district,
          organization_id: item.organization_id,
          source_url: item.source_url ?? '',
          source_type: item.source_type,
          source_published_at: item.source_published_at ?? '',
          published: item.status === 'published',
          featured: item.featured,
          slug: item.slug,
        });
      }
    });
  }

  protected write(): void {
    const id = this.id();
    if (!id) {
      return;
    }
    this.#http.post<AdminNews & { filled: string[] }>(`${API_URL}/admin/news/${id}/write`, {}, { context: aiBusy() }).subscribe({
      next: (saved) => {
        this.resource.set(saved);
        this.#notifications.show(saved.filled.length ? 'Tekst je napisan. Pročitajte ga pre objave.' : 'AI nije imao šta da dopuni.');
      },
      error: (error) => this.#notifications.show(apiErrorMessage(error)),
    });
  }

  save(publish?: boolean): void {
    if (publish !== undefined) {
      this.form.controls.published.setValue(publish);
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const { published, ...rest } = value;
    const payload: AdminNewsPayload = {
      ...rest,
      body: rest.body || null,
      source_url: rest.source_url || null,
      source_published_at: rest.source_published_at || null,
      status: published ? 'published' : 'draft',
      slug: rest.slug || null,
    };
    const request = this.id() ? this.#http.patch<AdminNews>(`${API_URL}/admin/news/${this.id()}`, payload) : this.#http.post<AdminNews>(`${API_URL}/admin/news`, payload);

    this.busy.set(true);
    this.error.set(null);
    request.subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.#notifications.show('Vest je sačuvana.');
        this.#status.refresh();
        this.saved.emit(saved);
        if (this.id()) {
          this.resource.set(saved);
        } else {
          this.#router.navigate(['/admin/vesti', saved.id]);
        }
      },
      error: (error) => {
        this.busy.set(false);
        this.error.set(apiErrorMessage(error));
      },
    });
  }
}
