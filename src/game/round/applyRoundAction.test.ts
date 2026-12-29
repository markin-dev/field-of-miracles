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
  prizeTeamIds: [],
  lastSnowball: null,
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

// Вращение на «Снежок»: команда выбирает соперника; у второй команды roundPoints очков раунда
const atSnowball = (roundPoints: number): GameState => ({
  ...afterSpin({ label: 'snowball', round: { phase: 'snowball' } }),
  scores: { ...FAKE_STATE.scores, 'team-2': { total: 0, round: roundPoints } },
});

// Вращение на «Приз»: команда выбирает
const PRIZE_STATE = afterSpin({ label: 'prize', round: { phase: 'prize' } });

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
      ['prize', 'prize'],
      ['snowball', 'letter'],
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

    it('Should wait for snowball target when other team has round points', () => {
      const state: GameState = { ...FAKE_STATE, scores: { ...FAKE_STATE.scores, 'team-2': { total: 0, round: 500 } } };
      const { round } = applyRoundAction(state, { type: 'spinWheel', random: spinTo('snowball') });

      expect(round?.phase).toBe('snowball');
    });

    it('Should forget last snowball on next spin', () => {
      const state: GameState = {
        ...FAKE_STATE,
        round: { ...FAKE_ROUND, lastSnowball: { fromTeamId: 'team-1', targetTeamId: 'team-2', amount: 300 } },
      };

      const { round } = applyRoundAction(state, { type: 'spinWheel', random: spinTo('500') });

      expect(round?.lastSnowball).toBeNull();
    });

    it('Should not spin while team must name letter', () => {
      const state = afterSpin({ label: '500' });

      expect(applyRoundAction(state, { type: 'spinWheel', random: spinTo('100') })).toBe(state);
    });

    it('Should pick every sector about equally often', () => {
      const counts = createRolls(WHEEL_SECTORS.length * 1000).reduce<number[]>((result, roll) => {
        const sectorIndex = applyRoundAction(FAKE_STATE, {
          type: 'spinWheel',
          random: { sectorRoll: roll, offsetRoll: 0, turnsRoll: 0 },
        }).round?.lastSpin?.sectorIndex;

        return result.map((count, index) => (index === sectorIndex ? count + 1 : count));
      }, Array.from({ length: WHEEL_SECTORS.length }, () => 0));

      expect(counts.every((count) => count >= 900 && count <= 1100)).toBe(true);
    });
  });

  describe('nameLetter', () => {
    it.each([
      ['Б', 1],
      ['О', undefined],
    ] satisfies [string, number | undefined][])('Should record the notice index only for a miss (%s)', (letter, expected) => {
      const { round } = applyRoundAction(afterSpin({ label: '500' }), {
        type: 'nameLetter',
        letter,
        wrongLetterMessageIndex: 1,
      });

      expect(round?.wrongLetterMessageIndex).toBe(expected);
    });

    it('Should not accept letter before spin', () => {
      expect(applyRoundAction(FAKE_STATE, { type: 'nameLetter', letter: 'О' })).toBe(FAKE_STATE);
    });

    it('Should add sector value for every opened cell and let team spin again', () => {
      const { round, scores } = applyRoundAction(afterSpin({ label: '500' }), { type: 'nameLetter', letter: 'О' });

      expect([scores['team-1'], round?.phase, round?.currentTeamId]).toEqual([{ total: 1000, round: 1300 }, 'spin', 'team-1']);
    });

    it('Should add 1000 for every opened cell after declined prize', () => {
      const { scores } = applyRoundAction(afterSpin({ label: 'prize' }), { type: 'nameLetter', letter: 'О' });

      expect(scores['team-1']).toEqual({ total: 1000, round: 2300 });
    });

    it('Should add 350 for every opened cell on snowball without target', () => {
      const state = applyRoundAction(FAKE_STATE, { type: 'spinWheel', random: spinTo('snowball') });
      const { round, scores } = applyRoundAction(state, { type: 'nameLetter', letter: 'О' });

      expect([scores['team-1'], round?.phase, round?.currentTeamId]).toEqual([{ total: 1000, round: 1000 }, 'spin', 'team-1']);
    });

    it.each(['500', 'snowball'])('Should pass turn when letter is missing on %s', (label) => {
      const { round, scores } = applyRoundAction(afterSpin({ label }), { type: 'nameLetter', letter: 'Б' });

      expect([scores['team-1'].round, round?.namedLetters, round?.currentTeamId, round?.phase]).toEqual([300, ['Б'], 'team-2', 'spin']);
    });

    it.each([
      [300, 600],
      [100, 200],
      [0, 300],
    ] satisfies [number, number][])('Should turn %s round points into %s on double', (points, expected) => {
      const state = afterSpin({ label: 'double', score: { total: 0, round: points } });
      const { scores } = applyRoundAction(state, { type: 'nameLetter', letter: 'О' });

      expect(scores['team-1'].round).toBe(expected);
    });

    it.each([0, 300])('Should keep %s points and pass turn on double when letter is missing', (points) => {
      const state = afterSpin({ label: 'double', score: { total: 0, round: points } });
      const { round, scores } = applyRoundAction(state, { type: 'nameLetter', letter: 'Б' });

      expect([scores['team-1'].round, round?.currentTeamId, round?.phase]).toEqual([points, 'team-2', 'spin']);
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
    it.each([
      ['Н', 1, 600],
      ['О', 2, 900],
    ] satisfies [string, number, number][])(
      'Should score each opened %s cell and keep the turn',
      (letter, cellNumber, roundPoints) => {
        const state = applyRoundAction(FAKE_STATE, { type: 'spinWheel', random: spinTo('plus') });
        const { round, scores } = applyRoundAction(state, { type: 'openCell', cellNumber });

        expect([round?.namedLetters, round?.phase, round?.currentTeamId, scores['team-1']]).toEqual([
          [letter], 'spin', 'team-1', { total: 1000, round: roundPoints },
        ]);
      },
    );

    it('Should ignore already open cell', () => {
      const state = afterSpin({ label: 'plus', round: { namedLetters: ['О'] } });

      expect(applyRoundAction(state, { type: 'openCell', cellNumber: 7 })).toBe(state);
    });

    it('Should ignore cell outside plus sector', () => {
      const state = afterSpin({ label: '500' });

      expect(applyRoundAction(state, { type: 'openCell', cellNumber: 1 })).toBe(state);
    });

    it('Should award cell points and word bonus when cell opens last letter', () => {
      const state = afterSpin({ label: 'plus', round: { namedLetters: ['Н', 'О', 'В', 'Ы', 'Й', 'Г'] } });
      const { round, scores } = applyRoundAction(state, { type: 'openCell', cellNumber: 8 });

      expect([round?.outcome, scores['team-1']]).toEqual([{ kind: 'won', teamId: 'team-1' }, { total: 2600, round: 0 }]);
    });
  });

  describe('guessWord', () => {
    it('Should not accept word before spin', () => {
      expect(applyRoundAction(FAKE_STATE, { type: 'guessWord', isCorrect: true })).toBe(FAKE_STATE);
    });

    it.each([
      ['500', 300, 2800],
      ['plus', 0, 2300],
      ['snowball', 0, 2350],
      ['prize', 0, 3000],
      ['double', 400, 2800],
      ['double', 0, 2300],
    ] satisfies [string, number, number][])('Should apply %s once to %i round points before the word bonus', (label, points, total) => {
      const state = afterSpin({ label, score: { total: 1000, round: points } });
      const { round, scores } = applyRoundAction(state, { type: 'guessWord', isCorrect: true });

      expect([round?.outcome, scores['team-1']]).toEqual([{ kind: 'won', teamId: 'team-1' }, { total, round: 0 }]);
    });

    it.each([
      ['prize', 'prize'],
      ['snowball', 'snowball'],
    ] satisfies [string, RoundState['phase']][])('Should not accept word while team chooses on %s', (label, phase) => {
      const state = afterSpin({ label, round: { phase } });

      expect(applyRoundAction(state, { type: 'guessWord', isCorrect: true })).toBe(state);
    });

    it('Should eliminate team and pass turn when word is wrong', () => {
      const state = afterSpin({ label: '500' });
      const { round, scores } = applyRoundAction(state, { type: 'guessWord', isCorrect: false });

      expect([round?.eliminatedTeamIds, round?.currentTeamId, round?.phase, scores]).toEqual([['team-1'], 'team-2', 'spin', state.scores]);
    });

    it('Should end round without winner when last team is wrong', () => {
      const state = afterSpin({ label: '500', round: { currentTeamId: 'team-3', eliminatedTeamIds: ['team-1', 'team-2'] } });
      const { round } = applyRoundAction(state, { type: 'guessWord', isCorrect: false });

      expect(round?.outcome).toEqual({ kind: 'noWinner' });
    });
  });

  describe('prize', () => {
    it.each([
      ['letter', { type: 'nameLetter', letter: 'О' }],
      ['cell', { type: 'openCell', cellNumber: 1 }],
      ['word', { type: 'guessWord', isCorrect: true }],
    ] satisfies [string, RoundAction][])('Should not accept %s before team chooses', (_title, action) => {
      expect(applyRoundAction(PRIZE_STATE, action)).toBe(PRIZE_STATE);
    });

    it('Should eliminate team with prize and pass turn', () => {
      const { round } = applyRoundAction(PRIZE_STATE, { type: 'takePrize' });

      expect([round?.eliminatedTeamIds, round?.prizeTeamIds, round?.currentTeamId, round?.phase]).toEqual([
        ['team-1'],
        ['team-1'],
        'team-2',
        'spin',
      ]);
    });

    it('Should end round without winner when last team takes prize', () => {
      const state = afterSpin({ label: 'prize', round: { phase: 'prize', eliminatedTeamIds: ['team-2', 'team-3'] } });

      expect(applyRoundAction(state, { type: 'takePrize' }).round?.outcome).toEqual({ kind: 'noWinner' });
    });

    it('Should move round points of prize team to total at round end', () => {
      const state = afterSpin({ label: 'prize', round: { phase: 'prize', eliminatedTeamIds: ['team-2', 'team-3'] } });

      expect(applyRoundAction(state, { type: 'takePrize' }).scores['team-1']).toEqual({ total: 1300, round: 0 });
    });

    it('Should play letter for 1000 when team declines prize', () => {
      const { round } = applyRoundAction(PRIZE_STATE, { type: 'declinePrize' });

      expect([round?.phase, round?.currentTeamId]).toEqual(['letter', 'team-1']);
    });

    it.each([
      ['takePrize', { type: 'takePrize' }],
      ['declinePrize', { type: 'declinePrize' }],
    ] satisfies [string, RoundAction][])('Should ignore %s outside prize choice', (_title, action) => {
      const state = afterSpin({ label: '500' });

      expect(applyRoundAction(state, action)).toBe(state);
    });
  });

  describe('throwSnowball', () => {
    it.each([
      [500, { total: 0, round: 200 }, { total: 1000, round: 600 }],
      [120, { total: 0, round: 0 }, { total: 1000, round: 420 }],
    ] satisfies [number, TeamScore, TeamScore][])('Should take snowball from team with %s round points', (points, target, thrower) => {
      const { scores } = applyRoundAction(atSnowball(points), { type: 'throwSnowball', targetTeamId: 'team-2' });

      expect([scores['team-2'], scores['team-1']]).toEqual([target, thrower]);
    });

    it('Should remember snowball and let team spin again', () => {
      const { round } = applyRoundAction(atSnowball(500), { type: 'throwSnowball', targetTeamId: 'team-2' });

      expect([round?.lastSnowball, round?.phase, round?.currentTeamId]).toEqual([
        { fromTeamId: 'team-1', targetTeamId: 'team-2', amount: 300 },
        'spin',
        'team-1',
      ]);
    });

    it('Should hit eliminated team too', () => {
      const state: GameState = {
      ...afterSpin({ label: 'snowball', round: { phase: 'snowball', eliminatedTeamIds: ['team-2'] } }),
      scores: { ...FAKE_STATE.scores, 'team-2': { total: 0, round: 500 } },
    };


      expect(applyRoundAction(state, { type: 'throwSnowball', targetTeamId: 'team-2' }).scores['team-2'].round).toBe(200);
    });

    it.each([
      ['self', 'team-1'],
      ['unknown team', 'team-9'],
      ['team without round points', 'team-3'],
    ] satisfies [string, string][])('Should ignore snowball at %s', (_title, targetTeamId) => {
      const state = atSnowball(500);

      expect(applyRoundAction(state, { type: 'throwSnowball', targetTeamId })).toBe(state);
    });

    it('Should ignore snowball outside snowball choice', () => {
      const state = afterSpin({ label: '500' });

      expect(applyRoundAction(state, { type: 'throwSnowball', targetTeamId: 'team-2' })).toBe(state);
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
