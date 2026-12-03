import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { VolleyballRuleDefs } from './rule-defs';
import { VolleyballRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_odbojka_pravila',
  themeClass: 'rules-volleyball',
  eyebrow: 'Sportovi i pravila',
  title: 'Pravila odbojke za decu',
  teacherNote: 'Za nastavnike: zvanična pravila FIVB 2025–2028 na našem jeziku su u trećoj kartici.',
  officialTab: 'Zvanična pravila',
  quizPraise: 'Bravo, pravi si odbojkaški stručnjak!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'FIVB — Official Volleyball Rules 2025–2028',
    note: 'Igraonica je naš sažetak za decu; u spornim situacijama važe zvanična pravila.',
  },
  picture: VolleyballRulePicture,
  defs: VolleyballRuleDefs,
};

@Component({
  selector: 'app-volleyball-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './volleyball-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-volleyball' },
  template: `<app-rules-playground />`,
})
export class VolleyballRules {}
