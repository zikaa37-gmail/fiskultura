import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { API_URL } from '../../core/http/api';
import { DialogShell } from '../../shared/dialog-shell/dialog-shell';
import { PhotoUpload } from '../../shared/photo-upload/photo-upload';
import { AdminUser } from './admin.model';

@Component({
  selector: 'app-user-photo-dialog',
  imports: [MatDialogModule, BUTTON_IMPORTS, DialogShell, PhotoUpload],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-dialog-shell [title]="'Fotografija: ' + user.name">
      <app-photo-upload [name]="user.name" [photoUrl]="photo()" [url]="endpoint" (changed)="photo.set($any($event).photo_url ?? null)" />
      <ng-container dialogActions>
        <button type="button" mat-flat-button [mat-dialog-close]="true">Gotovo</button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class UserPhotoDialog {
  protected readonly user = inject<AdminUser>(MAT_DIALOG_DATA);
  protected readonly photo = signal<string | null>(this.user.photo_url ?? null);
  protected readonly endpoint = `${API_URL}/admin/users/${this.user.id}/photo`;
}
