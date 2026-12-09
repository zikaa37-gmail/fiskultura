import { NgComponentOutlet } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, Injector, signal, ViewEncapsulation } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { BUTTON_IMPORTS } from '../../../../theme/ui/button';
import { Icon, IconName } from '../../../shared/icon/icon';
import { RuleCardDialog } from './rule-card-dialog';
import { RuleMedia } from './rule-media';
import { RulesProgressStore } from './rules-progress';
import { RULES_SPORT } from './rules-sport';
import { RuleCard, RuleDocument } from './rules-types';
import { CHIP_IMPORTS } from '../../../../theme/ui/chip';
import { LIST_IMPORTS } from '../../../../theme/ui/list';

type RulesTab = 'play' | 'quiz' | 'official';

@Component({
  selector: 'app-rules-playground',
  imports: [LIST_IMPORTS, CHIP_IMPORTS, NgComponentOutlet, RouterLink, BUTTON_IMPORTS, MatButtonToggleModule, Icon, RuleMedia],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './rules-playground.scss',
  templateUrl: './rules-playground.html',
})
export class RulesPlayground {
  readonly #dialog = inject(MatDialog);
  readonly #injector = inject(Injector);

  protected readonly sport = inject(RULES_SPORT);
  protected readonly progress = inject(RulesProgressStore).forSport(this.sport);
  protected readonly cards = this.sport.cards;
  protected readonly quiz = this.sport.quiz;

  protected readonly tab = signal<RulesTab>('play');
  protected readonly quizIndex = signal(0);
  protected readonly quizChoice = signal<number | null>(null);
  protected readonly quizScore = signal(0);
  protected readonly quizDone = signal(false);

  protected readonly currentQuestion = computed(() => this.quiz[this.quizIndex()]);
  protected readonly stars = computed(() => {
    const score = this.quizScore();
    return score === this.quiz.length ? 3 : score >= this.quiz.length * 0.7 ? 2 : score >= this.quiz.length * 0.4 ? 1 : 0;
  });

  constructor() {
    afterNextRender(() => this.progress.load());
  }

  protected docIcon(doc: RuleDocument): IconName {
    return doc.format === 'PDF' ? 'pdf' : doc.format === 'video' ? 'youtube' : 'external';
  }

  protected setTab(tab: RulesTab): void {
    this.tab.set(tab);
  }

  protected openCard(card: RuleCard): void {
    const themeClass = this.sport.themeClass ? [this.sport.themeClass] : [];
    this.#dialog.open(RuleCardDialog, {
      data: { index: this.cards.indexOf(card) },
      injector: this.#injector,
      width: '880px',
      maxWidth: '100vw',
      panelClass: ['app-dialog-panel', 'news-dialog-panel', 'rules-scope', ...themeClass],
      autoFocus: false,
    });
  }

  protected choose(index: number): void {
    if (this.quizChoice() !== null) {
      return;
    }
    this.quizChoice.set(index);
    if (index === this.currentQuestion().correct) {
      this.quizScore.update((score) => score + 1);
    }
  }

  protected nextQuestion(): void {
    if (this.quizIndex() + 1 < this.quiz.length) {
      this.quizIndex.update((index) => index + 1);
      this.quizChoice.set(null);
      return;
    }
    this.quizDone.set(true);
    this.progress.saveBest(this.quizScore());
  }

  protected restartQuiz(): void {
    this.quizIndex.set(0);
    this.quizChoice.set(null);
    this.quizScore.set(0);
    this.quizDone.set(false);
  }
}
