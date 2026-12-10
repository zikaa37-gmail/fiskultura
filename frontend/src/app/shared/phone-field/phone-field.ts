import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { FORM_FIELD_IMPORTS } from '../../../theme/ui/form-field';
import { FieldLabel } from '../field-label/field-label';

let nextId = 0;
import { MatInputModule } from '@angular/material/input';
import { formatPhone, isValidPhone } from '../../core/phone';

@Component({
  selector: 'app-phone-field',
  imports: [FORM_FIELD_IMPORTS, MatInputModule, FieldLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-field-label [for]="id" [text]="label()" [required]="true" info="Upišite kako vam odgovara (npr. 060 1234567). Čuva se kao +381 60 1234567, da može da se pozove sa mobilnog." />
    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <input
        #field
        [id]="id"
        matInput
        type="tel"
        inputmode="tel"
        maxlength="40"
        autocomplete="tel"
        placeholder="+381 60 1234567"
        [value]="value()"
        (input)="value.set(field.value)"
        (blur)="normalize(); touched.set(true)"
      />
      @if (missing()) {
        <mat-hint class="danger-text">Upišite broj telefona.</mat-hint>
      } @else if (invalid()) {
        <mat-hint class="danger-text">Broj nije ispravan. Upišite npr. 060 1234567.</mat-hint>
      }
    </mat-form-field>
  `,
  styles: `
    :host {
      display: grid;
    }
    mat-form-field {
      width: 100%;
    }
  `,
})
export class PhoneField {
  readonly value = model('');
  readonly label = input('Telefon');
  readonly touched = model(false);
  protected readonly id = `phone-${nextId++}`;

  protected readonly invalid = computed(() => !isValidPhone(this.value()));
  protected readonly missing = computed(() => this.touched() && !this.value().trim());

  protected normalize(): void {
    const formatted = formatPhone(this.value());
    if (formatted) {
      this.value.set(formatted);
    }
  }
}
