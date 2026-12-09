import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AthleticsRules } from '../athletics/athletics-rules';
import { BasketballRules } from '../basketball/basketball-rules';
import { DancesRules } from '../dances/dances-rules';
import { ElementaryGamesRules } from '../elementary-games/elementary-games-rules';
import { FutsalRules } from '../futsal/futsal-rules';
import { GymnasticsRules } from '../gymnastics/gymnastics-rules';
import { HandballRules } from '../handball/handball-rules';
import { JadzentRules } from '../jadzent/jadzent-rules';
import { PropsRules } from '../props/props-rules';
import { VolleyballRules } from '../volleyball/volleyball-rules';
import { RulesProgress } from './rules-progress';
import { RULES_SPORT, RulesSport } from './rules-sport';

describe('Igraonica pravila (rules-kit)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('napredak se broji samo za polja tog sporta i pamti po ključu', () => {
    const progress = new RulesProgress('fk_test_pravila', ['a', 'b']);
    progress.load();
    progress.markOpened('a');
    progress.markOpened('x');
    progress.saveBest(3);

    expect(progress.openedCount()).toBe(1);
    expect(progress.allOpened()).toBe(false);

    const again = new RulesProgress('fk_test_pravila', ['a', 'b']);
    again.load();
    expect(again.isOpened('a')).toBe(true);
    expect(again.state().best).toBe(3);
  });

  it('stranica sporta prikazuje svoje tekstove, polja i izvor', async () => {
    const fixture = TestBed.createComponent(DancesRules);
    await fixture.whenStable();
    const sport = fixture.debugElement.injector.get(RULES_SPORT);
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Plesovi za decu');
    expect(text).toContain('Muzika, video i izvori');
    expect(fixture.nativeElement.querySelectorAll('.rules-tile').length).toBe(sport.cards.length);
    expect(fixture.nativeElement.querySelector('.rp-defs')).not.toBeNull();
  });

  it('svaki sport ima jedinstven ključ napretka i polja sa jedinstvenim id-jem', async () => {
    const sports: RulesSport[] = [];
    for (const page of [AthleticsRules, BasketballRules, DancesRules, ElementaryGamesRules, FutsalRules, GymnasticsRules, HandballRules, JadzentRules, PropsRules, VolleyballRules]) {
      const fixture = TestBed.createComponent(page);
      sports.push(fixture.debugElement.injector.get(RULES_SPORT));
    }
    expect(new Set(sports.map((sport) => sport.progressKey)).size).toBe(sports.length);
    for (const sport of sports) {
      expect(new Set(sport.cards.map((card) => card.id)).size, sport.progressKey).toBe(sport.cards.length);
    }
  });
});
