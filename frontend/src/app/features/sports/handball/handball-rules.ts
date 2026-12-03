import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { HandballRuleDefs } from './rule-defs';
import { HandballRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_rukomet_pravila',
  themeClass: 'rules-handball',
  eyebrow: 'Sportovi i pravila',
  title: 'Pravila rukometa za decu',
  teacherNote: 'Za nastavnike: zvanična pravila IHF (izdanje 2025) su u trećoj kartici.',
  officialTab: 'Zvanična pravila',
  quizPraise: 'Bravo, pravi si rukometni stručnjak!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'IHF — Rules of the Game (Indoor Handball), 2025',
    note: 'Igraonica je naš sažetak za decu; u spornim situacijama važe zvanična pravila.',
  },
  picture: HandballRulePicture,
  defs: HandballRuleDefs,
};

@Component({
  selector: 'app-handball-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './handball-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-handball' },
  template: `<app-rules-playground />`,
})
export class HandballRules {}
