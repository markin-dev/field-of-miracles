import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundState, SpinRandom, TeamScore } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import { applyRoundAction, type RoundAction } from './applyRoundAction';

const FAKE_ROUND: RoundState = {
  questionIndex: 0,
  currentTeamId: 'team-1',
  eliminatedTeamIds: [],
  namedLetters: [],
  outcome: null,
  lastSpin: null,
  phase: 'spin',
};

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  teams: [
    { id: 'team-1', name: 'Ёлочки' },
    { id: 'team-2', name: 'Снежинки' },
    { id: 'team-3', name: 'Шишки' },
  ],
  nextTeamNumber: 4,
  questionSet: { source: { kind: 'test' }, questions: [{ text: 'Главный праздник', answer: 'НОВЫЙ ГОД' }] },
  roundCount: 1,
  currentRound: 1,
  round: FAKE_ROUND,
  playedQuestionIndexes: [0],
  startedTeamIds: ['team-1'],
  spinCount: 0,
  scores: {
    'team-1': { total: 1000, round: 300 },
    'team-2': { total: 0, round: 0 },
    'team-3': { total: 0, round: 0 },
  },
};

const sectorIndexOf = (label: string): number =>
  WHEEL_SECTORS.findIndex((sector) => (sector.kind === 'points' ? String(sector.value) : sector.kind) === label);

// sectorRoll в середине нужного сектора
const spinTo = (label: string): SpinRandom => ({
  sectorRoll: (sectorIndexOf(label) + 0.5) / WHEEL_SECTORS.length,
  offsetRoll: 0.5,
  turnsRoll: 0.5,
});

// Вращение уже было: команда ждёт букву на секторе label
const afterSpin = ({ label, round = {}, score }: { label: string; round?: Partial<RoundState>; score?: TeamScore }): GameState => ({
  ...FAKE_STATE,
  scores: score === undefined ? FAKE_STATE.scores : { ...FAKE_STATE.scores, 'team-1': score },
  round: {
    ...FAKE_ROUND,
    lastSpin: { id: 1, sectorIndex: sectorIndexOf(label), offsetRoll: 0.5, turnsRoll: 0.5, teamId: 'team-1' },
    phase: label === 'plus' ? 'cell' : 'letter',
    ...round,
  },
  spinCount: 1,
});

// Псевдослучайные числа 0…1 (генератор Парка — Миллера) — повторяемо, без случайности в тестах
const createRolls = (count: number): number[] => {
  const generator = { seed: 12345 };

  return Array.from({ length: count }, () => {
    generator.seed = (generator.seed * 48271) % 2147483647;

    return generator.seed / 2147483647;
  });
};

describe('applyRoundAction', () => {
  describe('spinWheel', () => {
    it('Should remember spin with next id and team', () => {
      const { spinCount, round } = applyRoundAction(FAKE_STATE, { type: 'spinWheel', random: spinTo('500') });

      expect([spinCount, round?.lastSpin]).toEqual([
        1,
        { id: 1, sectorIndex: sectorIndexOf('500'), offsetRoll: 0.5, turnsRoll: 0.5, teamId: 'team-1' },
      ]);
    });

    it.each([
      ['500', 'letter'],
      ['double', 'letter'],
      ['plus', 'cell'],
      ['prize', 'spin'],
      ['greeting', 'spin'],
      ['snowball', 'spin'],
    ] satisfies [string, RoundState['phase']][])('Should wait for next step after sector %s', (label, expected) => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'spinWheel', random: spinTo(label) });

      expect([round?.phase, round?.currentTeamId]).toEqual([expected, 'team-1']);
    });

    it('Should burn round points and pass turn on bankrupt', () => {
      const { round, scores } = applyRoundAction(FAKE_STATE, { type: 'spinWheel', random: spinTo('bankrupt') });

      expect([scores['team-1'], round?.currentTeamId, round?.phase]).toEqual([{ total: 1000, round: 0 }, 'team-2', 'spin']);
    });

    it('Should pass turn without changing points on zero', () => {
      const { round, scores } = applyRoundAction(FAKE_STATE, { type: 'spinWheel', random: spinTo('zero') });

      expect([scores['team-1'], round?.currentTeamId]).toEqual([{ total: 1000, round: 300 }, 'team-2']);
    });

    it('Should not spin while team must name letter', () => {
      const state = afterSpin({ label: '500' });

      expect(applyRoundAction(state, { type: 'spinWheel', random: spinTo('100') })).toBe(state);
    });

    it('Should pick every sector about equally often', () => {
      const counts = createRolls(18000).reduce<number[]>((result, roll) => {
        const sectorIndex = applyRoundAction(FAKE_STATE, {
          type: 'spinWheel',
          random: { sectorRoll: roll, offsetRoll: 0, turnsRoll: 0 },
        }).round?.lastSpin?.sectorIndex;

        return result.map((count, index) => (index === sectorIndex ? count + 1 : count));
      }, Array.from({ length: 18 }, () => 0));

      expect(counts.every((count) => count >= 900 && count <= 1100)).toBe(true);
    });
  });

  describe('nameLetter', () => {
    it('Should not accept letter before spin', () => {
      expect(applyRoundAction(FAKE_STATE, { type: 'nameLetter', letter: 'О' })).toBe(FAKE_STATE);
    });

    it('Should add sector value for every opened cell and let team spin again', () => {
      const { round, scores } = applyRoundAction(afterSpin({ label: '500' }), { type: 'nameLetter', letter: 'О' });

      expect([scores['team-1'], round?.phase, round?.currentTeamId]).toEqual([{ total: 1000, round: 1300 }, 'spin', 'team-1']);
    });

    it('Should pass turn when letter is missing', () => {
      const { round, scores } = applyRoundAction(afterSpin({ label: '500' }), { type: 'nameLetter', letter: 'Б' });

      expect([scores['team-1'].round, round?.namedLetters, round?.currentTeamId, round?.phase]).toEqual([300, ['Б'], 'team-2', 'spin']);
    });

    it.each([
      [300, 600],
      [0, 100],
    ] satisfies [number, number][])('Should turn %s round points into %s on double', (points, expected) => {
      const state = afterSpin({ label: 'double', score: { total: 0, round: points } });
      const { scores } = applyRoundAction(state, { type: 'nameLetter', letter: 'О' });

      expect(scores['team-1'].round).toBe(expected);
    });

    it('Should keep points on double when letter is missing', () => {
      const { scores } = applyRoundAction(afterSpin({ label: 'double' }), { type: 'nameLetter', letter: 'Б' });

      expect(scores['team-1'].round).toBe(300);
    });

    it('Should win round with bonus when last letter is opened', () => {
      const state = afterSpin({ label: '100', round: { namedLetters: ['Н', 'О', 'В', 'Ы', 'Й', 'Г'] } });
      const { round, scores } = applyRoundAction(state, { type: 'nameLetter', letter: 'Д' });

      expect([round?.outcome, scores['team-1']]).toEqual([{ kind: 'won', teamId: 'team-1' }, { total: 2400, round: 0 }]);
    });

    it.each([
      ['already named letter', 'О'],
      ['latin letter', 'O'],
    ] satisfies [string, string][])('Should ignore %s', (_title, letter) => {
      const state = afterSpin({ label: '500', round: { namedLetters: ['О'] } });

      expect(applyRoundAction(state, { type: 'nameLetter', letter })).toBe(state);
    });
  });

  describe('openCell', () => {
    it('Should open letter of chosen cell everywhere without points and let team spin again', () => {
      const { round, scores } = applyRoundAction(afterSpin({ label: 'plus' }), { type: 'openCell', cellNumber: 2 });

      expect([round?.namedLetters, round?.phase, scores['team-1'].round]).toEqual([['О'], 'spin', 300]);
    });

    it('Should ignore already open cell', () => {
      const state = afterSpin({ label: 'plus', round: { namedLetters: ['О'] } });

      expect(applyRoundAction(state, { type: 'openCell', cellNumber: 7 })).toBe(state);
    });

    it('Should ignore cell outside plus sector', () => {
      const state = afterSpin({ label: '500' });

      expect(applyRoundAction(state, { type: 'openCell', cellNumber: 1 })).toBe(state);
    });

    it('Should win round when cell opens last letter', () => {
      const state = afterSpin({ label: 'plus', round: { namedLetters: ['Н', 'О', 'В', 'Ы', 'Й', 'Г'] } });
      const { round } = applyRoundAction(state, { type: 'openCell', cellNumber: 8 });

      expect(round?.outcome).toEqual({ kind: 'won', teamId: 'team-1' });
    });
  });

  describe('guessWord', () => {
    it('Should not accept word before spin', () => {
      expect(applyRoundAction(FAKE_STATE, { type: 'guessWord', isCorrect: true })).toBe(FAKE_STATE);
    });

    it.each([
      ['letter', '500'],
      ['cell', 'plus'],
    ] satisfies [string, string][])('Should win round with bonus instead of %s', (_title, label) => {
      const { round, scores } = applyRoundAction(afterSpin({ label }), { type: 'guessWord', isCorrect: true });

      expect([round?.outcome, scores['team-1']]).toEqual([{ kind: 'won', teamId: 'team-1' }, { total: 2300, round: 0 }]);
    });

    it('Should eliminate team and pass turn when word is wrong', () => {
      const { round } = applyRoundAction(afterSpin({ label: '500' }), { type: 'guessWord', isCorrect: false });

      expect([round?.eliminatedTeamIds, round?.currentTeamId, round?.phase]).toEqual([['team-1'], 'team-2', 'spin']);
    });

    it('Should end round without winner when last team is wrong', () => {
      const state = afterSpin({ label: '500', round: { currentTeamId: 'team-3', eliminatedTeamIds: ['team-1', 'team-2'] } });
      const { round } = applyRoundAction(state, { type: 'guessWord', isCorrect: false });

      expect(round?.outcome).toEqual({ kind: 'noWinner' });
    });
  });

  describe('passTurn', () => {
    it('Should give turn to next team starting with spin', () => {
      const { round } = applyRoundAction(afterSpin({ label: '500' }), { type: 'passTurn' });

      expect([round?.currentTeamId, round?.phase]).toEqual(['team-2', 'spin']);
    });

    it('Should skip eliminated team', () => {
      const { round } = applyRoundAction(afterSpin({ label: '500', round: { eliminatedTeamIds: ['team-2'] } }), { type: 'passTurn' });

      expect(round?.currentTeamId).toBe('team-3');
    });
  });

  describe('revealWord', () => {
    it('Should end round without winner and move points to totals', () => {
      const { round, scores } = applyRoundAction(FAKE_STATE, { type: 'revealWord' });

      expect([round?.outcome, scores['team-1']]).toEqual([{ kind: 'noWinner' }, { total: 1300, round: 0 }]);
    });
  });

  describe('finished round', () => {
    it.each([
      [{ type: 'nameLetter', letter: 'О' }],
      [{ type: 'passTurn' }],
      [{ type: 'guessWord', isCorrect: true }],
      [{ type: 'revealWord' }],
      [{ type: 'spinWheel', random: { sectorRoll: 0, offsetRoll: 0, turnsRoll: 0 } }],
      [{ type: 'openCell', cellNumber: 1 }],
    ] satisfies [RoundAction][])('Should ignore %o', (action) => {
      const state = afterSpin({ label: '500', round: { outcome: { kind: 'noWinner' } } });

      expect(applyRoundAction(state, action)).toBe(state);
    });
  });
});
