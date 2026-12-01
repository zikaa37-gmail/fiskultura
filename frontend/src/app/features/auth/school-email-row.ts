import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { NotificationService } from '../../core/notification.service';

interface SchoolEmail {
  id: number;
  name: string;
  email: string | null;
}

@Component({
  selector: 'app-school-email-row',
  imports: [FormsModule, MatInputModule, BUTTON_IMPORTS, FORM_FIELD_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: grid;
      gap: 4px;
    }
    .school-email-form {
      display: grid;
      gap: 8px;
    }
    @media (min-width: 600px) {
      .school-email-form {
        grid-template-columns: 1fr auto;
        align-items: start;
      }
    }
  `,
  template: `
    @if (school(); as item) {
      <strong class="small">{{ item.name }}</strong>
      @if (item.email && !editing()) {
        <span class="small">
          Servisne informacije stižu na <a class="inline-link" [href]="'mailto:' + item.email">{{ item.email }}</a>
          <button type="button" mat-button theme="tertiary" size="xs" (click)="editing.set(true)">Promeni</button>
        </span>
      } @else {
        <span class="small muted">Upišite mejl sekretarijata ili opšti mejl škole, da škola dobija takmičenja i seminare na vreme.</span>
        <form class="school-email-form" (ngSubmit)="save(item.id)">
          <mat-form-field appearance="outline" size="sm">
            <mat-label>Mejl škole</mat-label>
            <input matInput type="email" name="email" autocomplete="off" [(ngModel)]="email" />
          </mat-form-field>
          <button type="submit" mat-stroked-button size="sm" [disabled]="!email().trim()">Sačuvaj mejl</button>
        </form>
      }
    }
  `,
})
export class SchoolEmailRow {
  readonly institutionId = input.required<number>();

  readonly #http = inject(HttpClient);
  readonly #notifications = inject(NotificationService);
  readonly #resource = httpResource<SchoolEmail>(() => `${API_URL}/institutions/${this.institutionId()}`);

  protected readonly school = linkedSignal(() => (this.#resource.hasValue() ? this.#resource.value() : null));
  protected readonly email = signal('');
  protected readonly editing = signal(false);

  protected save(id: number): void {
    this.#http.patch<{ email: string }>(`${API_URL}/institutions/${id}/email`, { email: this.email().trim() }).subscribe({
      next: ({ email }) => {
        this.school.update((current) => (current ? { ...current, email } : current));
        this.editing.set(false);
        this.email.set('');
        this.#notifications.show('Mejl škole je sačuvan. Hvala!');
      },
      error: (error) => this.#notifications.show(apiErrorMessage(error)),
    });
  }
}
