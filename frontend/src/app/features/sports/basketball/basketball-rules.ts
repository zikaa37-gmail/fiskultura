import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RulesPlayground } from '../rules-kit/rules-playground';
import { RULES_SPORT, RulesSport } from '../rules-kit/rules-sport';
import { PhotoCredit } from '../rules-kit/rules-types';
import { BasketballRuleDefs } from './rule-defs';
import { BasketballRulePicture } from './rule-picture';
import { QUIZ, RULE_CARDS, RULE_DOCUMENT_GROUPS, RULE_SOURCE_URL, PHOTO_CREDITS_NOTE } from './rules-content';
import photoCredits from '../../../../../public/slike/kosarka/photos/credits.json';

const SPORT: RulesSport = {
  progressKey: 'fk_kosarka_pravila',
  eyebrow: 'Sportovi i pravila',
  title: 'Pravila košarke za decu',
  teacherNote: 'Za nastavnike: zvanična pravila i posebna pravila KSS za mlađe kategorije su u trećoj kartici.',
  officialTab: 'Zvanična pravila',
  quizPraise: 'Bravo, pravi si košarkaški stručnjak!',
  cards: RULE_CARDS,
  quiz: QUIZ,
  groups: RULE_DOCUMENT_GROUPS,
  sourceUrl: RULE_SOURCE_URL,
  source: {
    label: 'Lige Košarkaškog saveza Srbije — Pravila igre',
    suffix: ' i FIBA',
    note: 'Igraonica je naš sažetak za decu; u spornim situacijama važe zvanična pravila.',
  },
  creditsNote: PHOTO_CREDITS_NOTE,
  credits: Object.values(photoCredits as Record<string, PhotoCredit>),
  picture: BasketballRulePicture,
  defs: BasketballRuleDefs,
};

@Component({
  selector: 'app-basketball-rules',
  imports: [RulesPlayground],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: RULES_SPORT, useValue: SPORT }],
  host: { class: 'rules-scope' },
  template: `<app-rules-playground />`,
})
export class BasketballRules {}
