import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { GymnasticsRuleDefs } from './rule-defs';
import { GymnasticsRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_gimnastika_pravila',
  themeClass: 'rules-gymnastics',
  eyebrow: 'Sportovi i pravila',
  title: 'Pravila gimnastike za decu',
  teacherNote: 'Za nastavnike: školski program, metodička literatura i pravila saveza su u trećoj kartici.',
  officialTab: 'Zvanična pravila',
  quizPraise: 'Bravo, pravi si mali gimnastičar!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'Sportska gimnastika II — Metodika sportske gimnastike (FSFV Niš)',
    suffix: ' i programi nastave i učenja',
    note: 'Igraonica je naš sažetak za decu; na času uvek važe uputstva nastavnika.',
  },
  picture: GymnasticsRulePicture,
  defs: GymnasticsRuleDefs,
};

@Component({
  selector: 'app-gymnastics-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './gymnastics-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-gymnastics' },
  template: `<app-rules-playground />`,
})
export class GymnasticsRules {}
