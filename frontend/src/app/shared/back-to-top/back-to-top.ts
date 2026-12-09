import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ICON_BUTTON_IMPORTS } from '../../../theme/ui/icon-button';

@Component({
  selector: 'app-back-to-top',
  imports: [ICON_BUTTON_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <button type="button" app-icon-button theme="primary" size="lg" icon="arrow-up" label="Na vrh stranice" class="back-to-top" (click)="toTop()"></button>
    }
  `,
})
export class BackToTop {
  protected readonly visible = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const update = () => this.visible.set(window.scrollY > Math.min(600, window.innerHeight));
      update();
      window.addEventListener('scroll', update, { passive: true });
      destroyRef.onDestroy(() => window.removeEventListener('scroll', update));
    });
  }

  protected toTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
