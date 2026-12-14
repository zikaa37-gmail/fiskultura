import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-user-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'user-avatar', '[style.--avatar-size.px]': 'size()', 'aria-hidden': 'true' },
  template: `
    @if (photoUrl(); as url) {
      <img [src]="url" alt="" loading="lazy" decoding="async" [width]="size()" [height]="size()" />
    } @else {
      {{ initials() }}
    }
  `,
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
      flex: none;
      width: var(--avatar-size, 36px);
      height: var(--avatar-size, 36px);
      overflow: hidden;
      border-radius: 50%;
      font-size: calc(var(--avatar-size, 36px) * 0.36);
      font-weight: 800;
      line-height: 1;
      color: var(--color-violet);
      background: color-mix(in srgb, var(--color-violet) 16%, var(--color-surface));
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
})
export class UserAvatar {
  readonly name = input<string | null>('');
  readonly photoUrl = input<string | null | undefined>(null);
  readonly size = input(36);

  protected readonly initials = computed(() =>
    (this.name() ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join(''),
  );
}
