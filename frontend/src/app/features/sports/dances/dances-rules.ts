import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { DancesRuleDefs } from './rule-defs';
import { DancesRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_plesovi_pravila',
  themeClass: 'rules-dances',
  eyebrow: 'Ritmika i ples',
  title: 'Plesovi za decu',
  teacherNote: 'Za nastavnike: muzika, video i izvori opisa koraka su u trećoj kartici.',
  tabsLabel: 'Deo stranice',
  officialTab: 'Muzika, video i izvori',
  quizPraise: 'Bravo, pravi si plesni stručnjak!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'UNESCO — Kolo, traditional folk dance',
    note: 'Igraonica je naš sažetak za decu; koraci su opisani prema navedenim izvorima. Kola se igraju različito od kraja do kraja — nastavnik može da izabere kolo svog kraja.',
  },
  picture: DancesRulePicture,
  defs: DancesRuleDefs,
};

@Component({
  selector: 'app-dances-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './dances-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-dances' },
  template: `<app-rules-playground />`,
})
export class DancesRules {}
