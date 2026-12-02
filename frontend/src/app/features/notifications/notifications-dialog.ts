import { ChangeDetectionStrategy, Component, inject, Injectable, signal } from '@angular/core';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { AuthService } from '../../core/auth/auth.service';
import { User } from '../../core/auth/user.model';
import { apiErrorMessage } from '../../core/http/api';
import { NotificationService } from '../../core/notification.service';
import { DialogShell } from '../../shared/dialog-shell/dialog-shell';
import { MailPreferences } from './mail-preferences';

@Component({
  selector: 'app-notifications-dialog',
  imports: [BUTTON_IMPORTS, MatDialogModule, DialogShell, MailPreferences],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-dialog-shell title="Obaveštenja mejlom">
      <p class="muted mb-3" translate="no">{{ email }}</p>
      <app-mail-preferences [(newsletter)]="newsletter" [(serviceInfo)]="serviceInfo" />
      @if (error(); as message) {
        <p class="form-error" role="alert">{{ message }}</p>
      }
      <ng-container dialogActions>
        <button type="button" mat-stroked-button theme="tertiary" mat-dialog-close>Zatvori</button>
        <button type="button" mat-flat-button [disabled]="busy()" (click)="save()">Sačuvaj</button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class NotificationsDialog {
  readonly #auth = inject(AuthService);
  readonly #ref = inject(MatDialogRef<NotificationsDialog, User>);
  readonly #notifications = inject(NotificationService);

  readonly #user = this.#auth.currentUser();
  protected readonly email = this.#user?.email ?? '';
  protected readonly newsletter = signal(this.#user?.newsletter ?? true);
  protected readonly serviceInfo = signal(this.#user?.service_info ?? true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected save(): void {
    this.busy.set(true);
    this.error.set(null);
    this.#auth.updateMail({ newsletter: this.newsletter(), service_info: this.serviceInfo() }).subscribe({
      next: (user) => {
        this.#notifications.show('Obaveštenja su sačuvana.');
        this.#ref.close(user);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error));
        this.busy.set(false);
      },
    });
  }
}

@Injectable({ providedIn: 'root' })
export class NotificationsDialogService {
  readonly #dialog = inject(MatDialog);

  open(): MatDialogRef<NotificationsDialog, User> {
    return this.#dialog.open(NotificationsDialog, { width: '520px', maxWidth: '100vw', panelClass: 'app-dialog-panel', autoFocus: false });
  }
}
