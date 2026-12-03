import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { PropsRuleDefs } from './rule-defs';
import { PropsRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_rekviziti_pravila',
  themeClass: 'rules-props',
  eyebrow: 'Sportovi i vežbe',
  title: 'Vežbe sa rekvizitima za decu',
  teacherNote: 'Vijača, obruč, lopta, medicinka, čunjevi i švedska klupa — kako se drže, kako se vežba i kako bezbedno. Za nastavnike: izvori i literatura su u trećoj kartici.',
  tabsLabel: 'Deo stranice',
  officialTab: 'Izvori i literatura',
  quizPraise: 'Bravo, pravi si majstor za rekvizite!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'FSFV Niš — Pripremna faza časa fizičkog vaspitanja',
    note: 'Igraonica je naš sažetak za decu; doziranje i metodiku nastavnik uvek prilagođava uzrastu i odeljenju.',
  },
  picture: PropsRulePicture,
  defs: PropsRuleDefs,
};

@Component({
  selector: 'app-props-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './props-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-props' },
  template: `<app-rules-playground />`,
})
export class PropsRules {}
