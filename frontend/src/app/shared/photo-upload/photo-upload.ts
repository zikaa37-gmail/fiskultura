import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { apiErrorMessage } from '../../core/http/api';
import { ConfirmService } from '../confirm-dialog/confirm-dialog';
import { InfoTip } from '../info-tip/info-tip';
import { UserAvatar } from '../user-avatar/user-avatar';

const SIDE = 800;

export interface PhotoOwner {
  photo_url?: string | null;
}

@Component({
  selector: 'app-photo-upload',
  imports: [BUTTON_IMPORTS, InfoTip, UserAvatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-user-avatar [name]="name()" [photoUrl]="shown()" [size]="88" />
    <div class="photo-actions">
      <div class="photo-title">
        <strong>Fotografija</strong>
        <app-info-tip label="Objašnjenje: Fotografija">
          Prikazuje se uz ime u imeniku, uz tekstove autora i u meniju naloga. Najbolje je lice izbliza; slika se seče na kvadrat.
        </app-info-tip>
      </div>
      <div class="photo-buttons">
        <button type="button" mat-stroked-button theme="tertiary" size="sm" (click)="file.click()">
          {{ shown() ? 'Promeni fotografiju' : 'Dodaj fotografiju' }}
        </button>
        @if (shown()) {
          <button type="button" mat-button theme="danger" size="sm" (click)="remove()">Ukloni</button>
        }
      </div>
      @if (error(); as message) {
        <p class="danger-text small" role="alert">{{ message }}</p>
      }
    </div>
    <input #file type="file" accept="image/*" hidden (change)="pick(file)" />
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .photo-actions {
      display: grid;
      gap: 6px;
      min-width: 0;
    }
    .photo-title {
      display: flex;
      align-items: center;
      gap: 2px;
    }
    .photo-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
  `,
})
export class PhotoUpload<T extends PhotoOwner = PhotoOwner> {
  readonly #http = inject(HttpClient);
  readonly #confirm = inject(ConfirmService);

  readonly name = input<string | null>('');
  readonly photoUrl = input<string | null | undefined>(null);
  readonly url = input('');
  readonly changed = output<T>();
  readonly picked = output<Blob | null>();

  protected readonly error = signal('');
  readonly #local = signal<string | null>(null);
  protected readonly shown = computed(() => this.#local() ?? this.photoUrl() ?? null);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#setLocal(null));
  }

  protected async pick(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    this.error.set('');
    const blob = await this.#square(file).catch(() => null);
    if (!blob) {
      this.error.set('Ovu sliku ne možemo da pročitamo. Pošaljite JPG ili PNG fotografiju.');
      return;
    }
    if (!this.url()) {
      this.#setLocal(URL.createObjectURL(blob));
      this.picked.emit(blob);
      return;
    }
    const body = new FormData();
    body.append('photo', blob, 'fotografija.jpg');
    this.#http.post<T>(this.url(), body).subscribe({
      next: (owner) => this.changed.emit(owner),
      error: (error) => this.error.set(apiErrorMessage(error)),
    });
  }

  protected remove(): void {
    if (!this.url()) {
      this.#setLocal(null);
      this.picked.emit(null);
      return;
    }
    this.#confirm
      .confirm({ title: 'Ukloniti fotografiju?', message: 'Umesto fotografije prikazivaće se inicijali.', confirmLabel: 'Ukloni', theme: 'danger' })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }
        this.#http.delete<T>(this.url()).subscribe({
          next: (owner) => this.changed.emit(owner),
          error: (error) => this.error.set(apiErrorMessage(error)),
        });
      });
  }

  #setLocal(url: string | null): void {
    const previous = this.#local();
    if (previous) {
      URL.revokeObjectURL(previous);
    }
    this.#local.set(url);
  }

  async #square(file: File): Promise<Blob | null> {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const side = Math.min(bitmap.width, bitmap.height);
    const target = Math.min(SIDE, side);
    const canvas = document.createElement('canvas');
    canvas.width = target;
    canvas.height = target;
    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }
    context.fillStyle = '#fff';
    context.fillRect(0, 0, target, target);
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, target, target);
    bitmap.close();
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  }
}
