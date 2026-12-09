import { computed, Injectable, signal } from '@angular/core';
import { RulesSport } from './rules-sport';

export interface RulesProgressState {
  opened: string[];
  best: number;
}

export class RulesProgress {
  readonly state = signal<RulesProgressState>({ opened: [], best: 0 });
  readonly openedCount = computed(() => this.state().opened.filter((id) => this.cardIds.includes(id)).length);
  readonly allOpened = computed(() => this.openedCount() === this.cardIds.length);

  #loaded = false;

  constructor(
    private readonly key: string,
    private readonly cardIds: string[],
  ) {}

  load(): void {
    if (!this.#loaded) {
      this.#loaded = true;
      this.state.set(this.#read());
    }
  }

  isOpened(id: string): boolean {
    return this.state().opened.includes(id);
  }

  markOpened(id: string): void {
    if (!this.isOpened(id)) {
      this.#save({ ...this.state(), opened: [...this.state().opened, id] });
    }
  }

  saveBest(score: number): void {
    if (score > this.state().best) {
      this.#save({ ...this.state(), best: score });
    }
  }

  reset(): void {
    this.#save({ opened: [], best: 0 });
  }

  #read(): RulesProgressState {
    try {
      const stored = JSON.parse(localStorage.getItem(this.key) ?? 'null') as Partial<RulesProgressState> | null;
      return { opened: Array.isArray(stored?.opened) ? stored.opened : [], best: Number(stored?.best) || 0 };
    } catch {
      return { opened: [], best: 0 };
    }
  }

  #save(state: RulesProgressState): void {
    this.state.set(state);
    try {
      localStorage.setItem(this.key, JSON.stringify(state));
    } catch {
      return;
    }
  }
}

@Injectable({ providedIn: 'root' })
export class RulesProgressStore {
  readonly #items = new Map<string, RulesProgress>();

  forSport(sport: RulesSport): RulesProgress {
    let progress = this.#items.get(sport.progressKey);
    if (!progress) {
      progress = new RulesProgress(
        sport.progressKey,
        sport.cards.map((card) => card.id),
      );
      this.#items.set(sport.progressKey, progress);
    }
    return progress;
  }
}
