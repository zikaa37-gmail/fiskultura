import { InjectionToken, Type } from '@angular/core';
import { PhotoCredit, QuizQuestion, RuleCard, RuleDocumentGroup } from './rules-types';

export interface RulesSource {
  prefix?: string;
  label: string;
  suffix?: string;
  note: string;
}

export interface RulesSport {
  progressKey: string;
  themeClass?: string;
  eyebrow: string;
  title: string;
  introAction?: string;
  teacherNote: string;
  tabsLabel?: string;
  officialTab: string;
  quizPraise: string;
  cards: RuleCard[];
  quiz: QuizQuestion[];
  groups: RuleDocumentGroup[];
  sourceUrl: string;
  source: RulesSource;
  creditsNote?: string;
  credits?: PhotoCredit[];
  picture: Type<unknown>;
  defs: Type<unknown>;
}

export const RULES_SPORT = new InjectionToken<RulesSport>('RULES_SPORT');
