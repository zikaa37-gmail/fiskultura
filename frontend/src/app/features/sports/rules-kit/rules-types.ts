export type RuleVerdict = 'ok' | 'bad' | null;

export type RuleFocus = [number, number, number];

export interface RuleFrame<P extends string = string> {
  picture?: P;
  image?: string;
  focus?: RuleFocus;
  caption: string;
  verdict: RuleVerdict;
  info: string;
  interactive?: boolean;
}

export interface RuleCard<P extends string = string> {
  id: string;
  title: string;
  picture?: P;
  image?: string;
  frames: RuleFrame<P>[];
  question: { text: string; answer: string };
}

export interface QuizQuestion<P extends string = string> {
  text: string;
  picture?: P;
  image?: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface RuleDocument {
  title: string;
  note: string;
  url: string;
  language: 'sr' | 'en';
  format: 'PDF' | 'DOCX' | 'sajt' | 'video';
}

export interface RuleDocumentGroup {
  title: string;
  description: string;
  documents: RuleDocument[];
}

export interface PhotoCredit {
  author: string;
  license: string;
  source: string;
}
