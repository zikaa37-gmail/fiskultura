import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TOGGLE_IMPORTS } from '../../../theme/ui/toggle';
import { InfoTip } from '../../shared/info-tip/info-tip';

@Component({
  selector: 'app-mail-preferences',
  imports: [FormsModule, TOGGLE_IMPORTS, InfoTip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'publish-toggles' },
  template: `
    <div class="toggle-row">
      <mat-slide-toggle [ngModel]="newsletter()" (ngModelChange)="newsletter.set($event)">Pregled novosti</mat-slide-toggle>
      <app-info-tip label="Objašnjenje: Pregled novosti">
        Jedan mejl 1. i 15. u mesecu: seminari, takmičenja i konkursi, vesti iz prosvete i tekstovi kolega, sa linkovima na portal. Vesti ne šaljemo
        pojedinačno.
      </app-info-tip>
    </div>
    <div class="toggle-row">
      <mat-slide-toggle [ngModel]="serviceInfo()" (ngModelChange)="serviceInfo.set($event)">Servisne informacije</mat-slide-toggle>
      <app-info-tip label="Objašnjenje: Servisne informacije">
        Mejl čim objavimo takmičenje, seminar ili konkurs za nivo škole i okrug iz tvog profila, da ništa ne propustiš.
      </app-info-tip>
    </div>
  `,
})
export class MailPreferences {
  readonly newsletter = model(true);
  readonly serviceInfo = model(true);
}
