import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { BUTTON_IMPORTS } from '../../../theme/ui/button';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MEMBER_STATUS_LABELS, MemberStatus, ROLE_LABELS, UserRole } from '../../core/auth/user.model';
import { API_URL, apiErrorMessage } from '../../core/http/api';
import { DISTRICTS } from '../../content/districts';
import { cleanSchools, SchoolsField } from '../../shared/school-field/schools-field';
import { UserSchool } from '../../core/auth/user.model';
import { Institution, matchDistrict } from '../community/institution.model';
import { DialogShell } from '../../shared/dialog-shell/dialog-shell';
import { PhoneField } from '../../shared/phone-field/phone-field';
import { formatPhone, isPhoneFilled } from '../../core/phone';
import { AdminUser } from './admin.model';
import { AuthService } from '../../core/auth/auth.service';
import { CHIP_IMPORTS } from '../../../theme/ui/chip';
import { ROLE_DESCRIPTIONS, roleNeedsPassword } from './role-dialog';
import { FieldLabel } from '../../shared/field-label/field-label';
import { PhotoUpload } from '../../shared/photo-upload/photo-upload';

@Component({
  selector: 'app-user-form-dialog',
  imports: [PhotoUpload, FieldLabel, FormsModule, MatDialogModule, BUTTON_IMPORTS, FORM_FIELD_IMPORTS, MatInputModule, MatSelectModule, DialogShell, PhoneField, SchoolsField, CHIP_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .user-form {
      display: grid;
      gap: 16px;
      padding-top: 4px;
    }
    mat-form-field {
      width: 100%;
    }
    .author-request {
      display: grid;
      gap: 4px;
      justify-items: start;
      padding: 12px;
      border: 1px solid var(--color-border);
      border-radius: 8px;
    }
  `,
  template: `
    <app-dialog-shell [title]="user ? 'Izmena korisnika' : 'Novi korisnik'">
      <div class="user-form">
        @if (user) {
          <app-photo-upload [name]="user.name" [photoUrl]="photo()" [url]="photoEndpoint" (changed)="photo.set($any($event).photo_url ?? null)" />
        } @else {
          <app-photo-upload [name]="name()" (picked)="newPhoto.set($event)" />
        }
        <div class="labeled-field">
          <app-field-label for="user-ime-i-prezime" text="Ime i prezime" />
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <input id="user-ime-i-prezime" matInput cdkFocusInitial maxlength="120" [ngModel]="name()" (ngModelChange)="name.set($event)" />
          </mat-form-field>
        </div>
        <div class="labeled-field">
          <app-field-label for="user-mejl" text="Mejl" />
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <input id="user-mejl" matInput type="email" maxlength="190" [ngModel]="email()" (ngModelChange)="email.set($event)" />
          </mat-form-field>
        </div>
        <app-phone-field [(value)]="phone" [(touched)]="phoneTouched" />
        @if (user?.author_request; as request) {
          @if (user?.role === 'user') {
            <div class="author-request">
              <mat-chip tone="warn">Želi da piše</mat-chip>
              <span class="small">Potpis: {{ request.byline || 'nije naveden' }}</span>
              @if (request.note) {
                <span class="small muted">{{ request.note }}</span>
              }
            </div>
          }
        }
        @if (isSelf) {
          <p class="small muted">Uloga: {{ roleLabels[role()] }} (svoju ulogu ne možete menjati)</p>
        } @else {
          <div class="labeled-field">
            <app-field-label for="user-uloga" text="Uloga" [info]="roleInfo" />
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-select id="user-uloga" [value]="role()" (selectionChange)="role.set($event.value)">
                @for (option of roles; track option) {
                  <mat-option [value]="option">{{ roleLabels[option] }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>
          @if (needsPassword()) {
            <div class="labeled-field">
              <app-field-label for="user-admin-password" text="Vaša lozinka" info="Za ulogu urednika ili admina traži se lozinka vašeg naloga (ne korisnikova), da niko ne može da podigne pristup sa vašeg otključanog računara." />
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <input id="user-admin-password" #passwordInput matInput type="password" autocomplete="current-password" [ngModel]="adminPassword()" (ngModelChange)="adminPassword.set($event); passwordError.set('')" />
              </mat-form-field>
              @if (passwordError(); as message) {
                <p class="danger-text small" role="alert">{{ message }}</p>
              }
            </div>
          }
        }
        <div class="labeled-field">
          <app-field-label for="user-status" text="Status" />
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-select id="user-status" [value]="memberStatus()" (selectionChange)="memberStatus.set($event.value)">
              <mat-option value="">Nije navedeno</mat-option>
              @for (option of statuses; track option) {
                <mat-option [value]="option">{{ statusLabels[option] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
        <app-schools-field [(value)]="schools" (picked)="pickSchool($event)" />
        <div class="labeled-field">
          <app-field-label for="user-opstina" text="Opština" />
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <input id="user-opstina" matInput maxlength="120" [ngModel]="municipality()" (ngModelChange)="municipality.set($event)" />
          </mat-form-field>
        </div>
        <div class="labeled-field">
          <app-field-label for="user-okrug" text="Okrug" />
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-select id="user-okrug" [value]="district()" (selectionChange)="district.set($event.value)">
              <mat-option value="">Nije navedeno</mat-option>
              @for (option of districts; track option) {
                <mat-option [value]="option">{{ option }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
        @if (error(); as message) {
          <p #errorText class="danger-text small" role="alert">{{ message }}</p>
        }
      </div>
      <ng-container dialogActions>
        <button type="button" mat-button [mat-dialog-close]="false">Otkaži</button>
        <button type="button" mat-flat-button [disabled]="!canSave()" (click)="save()">{{ user ? 'Sačuvaj' : 'Dodaj' }}</button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class UserFormDialog {
  readonly #http = inject(HttpClient);
  readonly #dialogRef = inject<MatDialogRef<UserFormDialog, AdminUser>>(MatDialogRef);

  protected readonly user = inject<AdminUser | null>(MAT_DIALOG_DATA);
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly roleInfo = (Object.keys(ROLE_LABELS) as UserRole[]).map((role) => `${ROLE_LABELS[role]}: ${ROLE_DESCRIPTIONS[role]}`).join(' ');
  protected readonly isSelf = !!this.user && this.user.id === inject(AuthService).currentUser()?.id;
  protected readonly roles = Object.keys(ROLE_LABELS) as UserRole[];
  protected readonly statuses = Object.keys(MEMBER_STATUS_LABELS) as MemberStatus[];
  protected readonly statusLabels = MEMBER_STATUS_LABELS;
  protected readonly districts = DISTRICTS;

  protected pickSchool(school: Institution): void {
    if (!this.municipality() && (school.municipality || school.place)) {
      this.municipality.set(school.municipality ?? school.place ?? '');
    }
    const district = matchDistrict(school.district, DISTRICTS);
    if (!this.district() && district) {
      this.district.set(district);
    }
  }

  protected readonly name = signal(this.user?.name ?? '');
  protected readonly email = signal(this.user?.email ?? '');
  protected readonly phone = signal(this.user?.phone ?? '');
  protected readonly role = signal<UserRole>(this.user?.role ?? 'user');
  protected readonly memberStatus = signal<MemberStatus | ''>(this.user?.member_status ?? '');
  protected readonly schools = signal<UserSchool[]>(this.user?.schools ?? []);
  protected readonly municipality = signal(this.user?.municipality ?? '');
  protected readonly district = signal(this.user?.district ?? '');
  protected readonly photo = signal<string | null>(this.user?.photo_url ?? null);
  protected readonly photoEndpoint = this.user ? `${API_URL}/admin/users/${this.user.id}/photo` : '';
  protected readonly newPhoto = signal<Blob | null>(null);
  protected readonly adminPassword = signal('');
  protected readonly phoneTouched = signal(false);
  protected readonly error = signal('');
  protected readonly passwordError = signal('');
  private readonly passwordInput = viewChild<ElementRef<HTMLInputElement>>('passwordInput');
  private readonly errorText = viewChild<ElementRef<HTMLElement>>('errorText');
  readonly #injector = inject(Injector);
  protected readonly saving = signal(false);

  protected readonly needsPassword = computed(() => roleNeedsPassword(this.user?.role ?? 'user', this.role()));
  protected readonly canSave = computed(() => !this.saving() && !!this.name().trim() && !!this.email().trim() && (!this.needsPassword() || !!this.adminPassword()));

  protected save(): void {
    this.phoneTouched.set(true);
    if (!this.canSave() || !isPhoneFilled(this.phone())) {
      return;
    }
    const profile = {
      name: this.name().trim(),
      email: this.email().trim(),
      phone: formatPhone(this.phone()),
      member_status: this.memberStatus() || null,
      schools: cleanSchools(this.schools()),
      municipality: this.municipality().trim() || null,
      district: this.district() || null,
    };
    const request = this.user
      ? this.#http.patch<AdminUser>(`${API_URL}/admin/users/${this.user.id}`, {
          ...profile,
          ...(this.role() !== this.user.role ? { role: this.role() } : {}),
          ...(this.needsPassword() ? { password: this.adminPassword() } : {}),
        })
      : this.#http.post<AdminUser>(`${API_URL}/admin/users`, { ...profile, role: this.role(), password: this.adminPassword() || null, invite: false });
    this.saving.set(true);
    this.error.set('');
    this.passwordError.set('');
    request.subscribe({
      next: (saved) => this.#finish(saved),
      error: (error) => {
        this.saving.set(false);
        if (error?.error?.errors?.password && this.needsPassword()) {
          this.passwordError.set(apiErrorMessage(error));
          afterNextRender(() => this.passwordInput()?.nativeElement.focus(), { injector: this.#injector });
          return;
        }
        this.error.set(apiErrorMessage(error));
        afterNextRender(() => this.errorText()?.nativeElement.scrollIntoView({ block: 'center' }), { injector: this.#injector });
      },
    });
  }

  #finish(saved: AdminUser): void {
    const photo = this.newPhoto();
    if (this.user || !photo) {
      this.#dialogRef.close(saved);
      return;
    }
    const body = new FormData();
    body.append('photo', photo, 'fotografija.jpg');
    this.#http.post<AdminUser>(`${API_URL}/admin/users/${saved.id}/photo`, body).subscribe({
      next: (withPhoto) => this.#dialogRef.close(withPhoto),
      error: () => this.#dialogRef.close(saved),
    });
  }
}
