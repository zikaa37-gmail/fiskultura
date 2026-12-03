import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { filter } from 'rxjs';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { NotificationService } from '../../core/notification.service';
import { formatDateTime } from '../../core/content/content.model';
import { ConfirmService } from '../../shared/confirm-dialog/confirm-dialog';

interface ManualJob {
  key: string;
  label: string;
  description: string;
  ai: boolean;
  running: boolean;
  last: { started_at: string; finished_at: string; ok: boolean; output: string; by: string | null } | null;
}

const POLL_MS = 5000;

@Component({
  selector: 'app-admin-jobs',
  imports: [MatProgressBarModule, BUTTON_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .jobs {
      display: grid;
      gap: 12px;
      margin: 16px 0;
    }
    .job {
      display: grid;
      gap: 8px;
      padding: 14px 16px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      background: var(--color-surface);
    }
    .job-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .job-head h2 {
      margin: 0;
      font-size: 17px;
    }
    .tag {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--color-border);
    }
    .output {
      margin: 0;
      white-space: pre-wrap;
      font-size: 13px;
    }
  `,
  template: `
    <p class="muted">
      Ovi poslovi se ne pokreću sami. Poslovi sa oznakom „AI“ troše plaćeni AI kredit, zato ih pokrenite samo kad zatreba.
      Posao radi na serveru i posle zatvaranja stranice.
    </p>
    @if (resource.isLoading() && !jobs().length) {
      <mat-progress-bar mode="indeterminate" />
    }
    @if (resource.error()) {
      <p class="form-error" role="alert">Poslovi nisu učitani. Pokušajte ponovo.</p>
    }
    <div class="jobs">
      @for (job of jobs(); track job.key) {
        <section class="job" [attr.data-testid]="'job-' + job.key">
          <div class="job-head">
            <h2>
              {{ job.label }}
              @if (job.ai) {
                <span class="tag">AI</span>
              }
            </h2>
            <button type="button" mat-flat-button [disabled]="job.running || starting() === job.key" (click)="run(job)" [attr.data-testid]="'run-' + job.key">
              {{ job.running ? 'Radi…' : 'Pokreni' }}
            </button>
          </div>
          <p class="muted">{{ job.description }}</p>
          @if (job.running) {
            <mat-progress-bar mode="indeterminate" />
          }
          @if (job.last; as last) {
            <p class="muted">
              Poslednje pokretanje: {{ dateTime(last.finished_at) }}{{ last.by ? ' (' + last.by + ')' : '' }} — {{ last.ok ? 'završeno' : 'nije uspelo' }}.
            </p>
            @if (last.output) {
              <p class="output">{{ last.output }}</p>
            }
          } @else {
            <p class="muted">Još nije pokretan odavde.</p>
          }
        </section>
      }
    </div>
  `,
})
export class AdminJobs {
  readonly #http = inject(HttpClient);
  readonly #notifications = inject(NotificationService);
  readonly #confirm = inject(ConfirmService);

  protected readonly resource = httpResource<{ data: ManualJob[] }>(() => `${API_URL}/admin/jobs`);
  protected readonly jobs = computed(() => (this.resource.hasValue() ? this.resource.value().data : []));
  protected readonly starting = signal<string | null>(null);
  readonly #anyRunning = computed(() => this.jobs().some((job) => job.running));

  constructor() {
    effect((onCleanup) => {
      if (!this.#anyRunning()) {
        return;
      }
      const timer = setInterval(() => this.resource.reload(), POLL_MS);
      onCleanup(() => clearInterval(timer));
    });
  }

  protected dateTime(value: string): string {
    return formatDateTime(value);
  }

  protected run(job: ManualJob): void {
    const message = job.ai ? `${job.description} Ovo troši plaćeni AI kredit.` : job.description;
    this.#confirm
      .confirm({ title: `Pokrenuti: ${job.label}?`, message, confirmLabel: 'Pokreni', theme: job.ai ? 'danger' : 'primary' })
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.starting.set(job.key);
        this.#http.post<ManualJob>(`${API_URL}/admin/jobs/${job.key}/run`, {}).subscribe({
          next: () => {
            this.starting.set(null);
            this.#notifications.show(`Pokrenuto: ${job.label}.`);
            this.resource.reload();
          },
          error: (error) => {
            this.starting.set(null);
            this.#notifications.show(apiErrorMessage(error));
            this.resource.reload();
          },
        });
      });
  }
}
