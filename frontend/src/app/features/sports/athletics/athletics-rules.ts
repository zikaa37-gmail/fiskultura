import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { AthleticsRuleDefs } from './rule-defs';
import { AthleticsRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_atletika_pravila',
  themeClass: 'rules-athletics',
  eyebrow: 'Sportovi i pravila',
  title: 'Pravila atletike za decu',
  teacherNote: 'Za nastavnike: pravila Svetske atletike (i prevod Srpskog atletskog saveza) i školski program su u trećoj kartici.',
  officialTab: 'Zvanična pravila',
  quizPraise: 'Bravo, pravi si atletski stručnjak!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'World Athletics — Book of Rules (Book C)',
    note: 'Igraonica je naš sažetak za decu; u spornim situacijama važe zvanična pravila.',
  },
  picture: AthleticsRulePicture,
  defs: AthleticsRuleDefs,
};

@Component({
  selector: 'app-athletics-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './athletics-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-athletics' },
  template: `<app-rules-playground />`,
})
export class AthleticsRules {}
