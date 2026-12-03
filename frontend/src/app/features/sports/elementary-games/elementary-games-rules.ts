import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { ElementaryGamesRuleDefs } from './rule-defs';
import { ElementaryGamesRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL } from './rules-content';

const SPORT: RulesSport = {
  progressKey: 'fk_elementarne_igre_pravila',
  themeClass: 'rules-elementary',
  eyebrow: 'Sportovi i pravila',
  title: 'Elementarne igre za decu',
  introAction: 'kako se igra',
  teacherNote: 'Za nastavnike: elementarne igre nemaju zvanična pravila — opisane su varijante iz nastavne literature, navedene u trećoj kartici.',
  officialTab: 'Izvori i literatura',
  quizPraise: 'Bravo, znaš sva pravila igara!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    prefix: 'Glavni izvor',
    label: 'Elementarne igre kao sredstvo uvodnog dijela sata (FSFV Niš)',
    note: 'Igraonica je naš sažetak za decu; pre igre dogovorite pravila koja važe u vašem odeljenju.',
  },
  picture: ElementaryGamesRulePicture,
  defs: ElementaryGamesRuleDefs,
};

@Component({
  selector: 'app-elementary-games-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './elementary-games-rules.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope rules-elementary' },
  template: `<app-rules-playground />`,
})
export class ElementaryGamesRules {}
