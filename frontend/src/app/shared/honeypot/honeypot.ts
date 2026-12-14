import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-honeypot',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      position: absolute;
      left: -10000px;
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
  `,
  template: `
    <label>
      Website
      <input type="text" name="website" tabindex="-1" autocomplete="off" [formControl]="control()" />
    </label>
  `,
})
export class Honeypot {
  readonly control = input.required<FormControl<string>>();
}
