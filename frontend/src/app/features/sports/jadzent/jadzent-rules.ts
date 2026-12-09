import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { JadzentRuleDefs } from './rule-defs';
import { JadzentRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_jadzent_pravila',
  themeClass: 'rules-jadzent',
  eyebrow: 'Sportovi i pravila',
  title: 'Pravila jadženta za decu',
  teacherNote: 'Za nastavnike: pravila sa zvaničnog sajta jadženta su u trećoj kartici.',
  officialTab: 'Zvanična pravila',
  quizPraise: 'Bravo, pravi si džentlmen jadženta!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'jadzent.fiskultura.rs — Pravila igre',
    note: 'Igraonica je naš sažetak za decu; u spornim situacijama važe zvanična pravila.',
  },
  picture: JadzentRulePicture,
  defs: JadzentRuleDefs,
};

@Component({
  selector: 'app-jadzent-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './jadzent-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-jadzent' },
  template: `<app-rules-playground />`,
})
export class JadzentRules {}
