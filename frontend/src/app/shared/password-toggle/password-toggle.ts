import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { ICON_BUTTON_IMPORTS } from '../../../theme/ui/icon-button';

@Component({
  selector: 'app-password-toggle',
  imports: [ICON_BUTTON_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      app-icon-button
      theme="ghost"
      class="password-toggle"
      [icon]="visible() ? 'eye-slash' : 'eye'"
      [label]="visible() ? 'Sakrij lozinku' : 'Prikaži lozinku'"
      [attr.aria-pressed]="visible()"
      (click)="toggle()"
    ></button>
  `,
})
export class PasswordToggle {
  readonly input = input.required<HTMLInputElement>();

  protected readonly visible = signal(false);

  protected toggle(): void {
    const next = !this.visible();
    this.visible.set(next);
    this.input().type = next ? 'text' : 'password';
  }
}
