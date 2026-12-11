import { ChangeDetectionStrategy, Component, inject, linkedSignal, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { busyContext } from '../../core/http/busy';
import { ConfirmService } from '../../shared/confirm-dialog/confirm-dialog';
import { DialogShell } from '../../shared/dialog-shell/dialog-shell';
import { FieldLabel } from '../../shared/field-label/field-label';
import { AdminUser } from './admin.model';

interface LetterDraft {
  subject: string;
  body: string;
  from: string;
  reply_to: string;
  sent_at: string | null;
}

@Component({
  selector: 'app-personal-letter-dialog',
  imports: [FormsModule, MatDialogModule, MatInputModule, MatProgressBarModule, BUTTON_IMPORTS, FORM_FIELD_IMPORTS, DialogShell, FieldLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .letter-form {
      display: grid;
      gap: 16px;
      padding-top: 4px;
    }
    mat-form-field {
      width: 100%;
    }
    .letter-meta {
      display: grid;
      gap: 2px;
      margin: 0;
      overflow-wrap: anywhere;
    }
    textarea {
      min-height: 50vh;
      line-height: 1.5;
    }
  `,
  template: `
    <app-dialog-shell [title]="'Lično pismo: ' + user.name" [closable]="false">
      @if (draft.isLoading()) {
        <mat-progress-bar mode="indeterminate" />
      }
      @if (draft.hasValue()) {
        @let info = draft.value();
        <div class="letter-form">
          <p class="letter-meta small muted">
            <span>Za: {{ user.name }}, {{ user.email }}</span>
            <span>Od: {{ info.from }}</span>
            <span>Odgovor stiže na: {{ info.reply_to }}</span>
          </p>
          <div class="labeled-field">
            <app-field-label for="letter-subject" text="Naslov" />
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <input id="letter-subject" matInput maxlength="190" [ngModel]="subject()" (ngModelChange)="subject.set($event)" />
            </mat-form-field>
          </div>
          <div class="labeled-field">
            <app-field-label for="letter-body" text="Pismo" info="Ovo je predlog. Dopiši ili promeni šta god želiš (npr. temu teksta za ovog kolegu), pa pošalji. Ide samo ovom kolegi i samo jednom. Oznaka {profil} u mejlu postaje link „Otvori svoj profil na fiskultura.rs”, a {mreže} ikonice Instagrama i Facebook-a." />
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <textarea id="letter-body" matInput cdkFocusInitial rows="18" maxlength="10000" [ngModel]="body()" (ngModelChange)="body.set($event)"></textarea>
            </mat-form-field>
          </div>
        </div>
      } @else if (draft.error()) {
        <p class="danger-text small" role="alert">Predlog pisma nije učitan. Pokušajte ponovo.</p>
      }
      @if (error(); as message) {
        <p class="danger-text small" role="alert">{{ message }}</p>
      }
      <ng-container dialogActions>
        <button type="button" mat-button (click)="cancel()">Otkaži</button>
        <button type="button" mat-flat-button [disabled]="sending() || !subject().trim() || !body().trim()" (click)="send()">Pošalji</button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class PersonalLetterDialog {
  readonly #http = inject(HttpClient);
  readonly #dialogRef = inject<MatDialogRef<PersonalLetterDialog, AdminUser | null>>(MatDialogRef);
  readonly #confirm = inject(ConfirmService);

  protected readonly user = inject<AdminUser>(MAT_DIALOG_DATA);
  protected readonly draft = httpResource<LetterDraft>(() => `${API_URL}/admin/users/${this.user.id}/letter`);
  protected readonly subject = linkedSignal(() => (this.draft.hasValue() ? this.draft.value().subject : ''));
  protected readonly body = linkedSignal(() => (this.draft.hasValue() ? this.draft.value().body : ''));
  protected readonly sending = signal(false);
  protected readonly error = signal('');

  protected cancel(): void {
    const original = this.draft.hasValue() ? this.draft.value() : null;
    if (!original || (this.subject() === original.subject && this.body() === original.body)) {
      this.#dialogRef.close(null);
      return;
    }
    this.#confirm
      .confirm({ title: 'Odbaciti pismo?', message: 'Izmene u pismu se ne čuvaju. Pismo nije poslato.', confirmLabel: 'Odbaci', theme: 'danger' })
      .subscribe((confirmed) => confirmed && this.#dialogRef.close(null));
  }

  protected send(): void {
    this.sending.set(true);
    this.error.set('');
    this.#http
      .post<AdminUser>(`${API_URL}/admin/users/${this.user.id}/letter`, { subject: this.subject().trim(), body: this.body() }, { context: busyContext('Šaljem pismo…') })
      .subscribe({
        next: (saved) => this.#dialogRef.close(saved),
        error: (error) => {
          this.sending.set(false);
          this.error.set(apiErrorMessage(error));
        },
      });
  }
}
