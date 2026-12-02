import { ChangeDetectionStrategy, Component, inject, Injectable, viewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { DialogShell } from '../../shared/dialog-shell/dialog-shell';
import { AdminNews } from './admin.model';
import { AdminNewsForm } from './admin-news-form';

@Component({
  selector: 'app-news-edit-dialog',
  imports: [MatDialogModule, BUTTON_IMPORTS, DialogShell, AdminNewsForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-dialog-shell title="Izmena vesti">
      <app-admin-news-form [id]="id" [embedded]="true" (saved)="close($event)" />
      <ng-container dialogActions>
        <button type="button" mat-stroked-button theme="tertiary" mat-dialog-close>Zatvori</button>
        <button type="button" mat-stroked-button [disabled]="form().busy()" (click)="form().save(false)">Sačuvaj kao nacrt</button>
        <button type="button" mat-flat-button [disabled]="form().busy()" (click)="form().save(true)">Sačuvaj i objavi</button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class NewsEditDialog {
  readonly #ref = inject(MatDialogRef<NewsEditDialog, AdminNews>);
  protected readonly id = String(inject<number>(MAT_DIALOG_DATA));
  protected readonly form = viewChild.required(AdminNewsForm);

  protected close(news: AdminNews): void {
    this.#ref.close(news);
  }
}

@Injectable({ providedIn: 'root' })
export class NewsEditDialogService {
  readonly #dialog = inject(MatDialog);

  open(id: number): Observable<AdminNews | undefined> {
    return this.#dialog
      .open<NewsEditDialog, number, AdminNews>(NewsEditDialog, { data: id, width: '760px', maxWidth: '100vw', panelClass: 'app-dialog-panel', autoFocus: false })
      .afterClosed();
  }
}
