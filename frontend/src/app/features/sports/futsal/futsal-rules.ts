import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { FutsalRuleDefs } from './rule-defs';
import { FutsalRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_mali_fudbal_pravila',
  themeClass: 'rules-futsal',
  eyebrow: 'Sportovi i pravila',
  title: 'Pravila malog fudbala (futsala) za decu',
  teacherNote: 'Za nastavnike: zvanična pravila FIFA za futsal (izdanje 2025/26) su u trećoj kartici.',
  officialTab: 'Zvanična pravila',
  quizPraise: 'Bravo, pravi si futsal stručnjak!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'FIFA — Futsal Laws of the Game 2025/26',
    note: 'Igraonica je naš sažetak za decu; u spornim situacijama važe zvanična pravila.',
  },
  picture: FutsalRulePicture,
  defs: FutsalRuleDefs,
};

@Component({
  selector: 'app-futsal-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './futsal-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-futsal' },
  template: `<app-rules-playground />`,
})
export class FutsalRules {}
