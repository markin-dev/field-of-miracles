import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundState } from '@/game/types';
import { applyDebugAction } from './applyDebugAction';

const FAKE_ROUND: RoundState = {
  questionIndex: 0,
  currentTeamId: 'team-1',
  eliminatedTeamIds: ['team-3'],
  namedLetters: ['О'],
  outcome: null,
  lastSpin: null,
  phase: 'letter',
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
  questionSet: {
    source: { kind: 'test' },
    questions: [
      { text: 'Главный праздник', answer: 'НОВЫЙ ГОД' },
      { text: 'Дерево', answer: 'ЁЛКА' },
    ],
  },
  roundCount: 2,
  currentRound: 1,
  round: FAKE_ROUND,
  playedQuestionIndexes: [0],
  startedTeamIds: ['team-1'],
  scores: {
    'team-1': { total: 1000, round: 300 },
    'team-2': { total: 500, round: 200 },
    'team-3': { total: 0, round: 0 },
  },
};

const QUICK_START_RANDOM = { questionRoll: 0, teamRoll: 0 };

describe('applyDebugAction', () => {
  describe('debugQuickStart', () => {
    it('Should start first round with given teams', () => {
      const state = applyDebugAction(createInitialState(), {
        type: 'debugQuickStart',
        teamNames: ['Ёлочки', 'Шишки'],
        random: QUICK_START_RANDOM,
      });

      expect([state.stage, state.currentRound, state.teams.map(({ name }) => name)]).toEqual(['playing', 1, ['Ёлочки', 'Шишки']]);
    });

    it('Should replace running game', () => {
      const state = applyDebugAction(FAKE_STATE, { type: 'debugQuickStart', teamNames: ['А', 'Б'], random: QUICK_START_RANDOM });

      expect(state.scores).toEqual({ 'team-1': { total: 0, round: 0 }, 'team-2': { total: 0, round: 0 } });
    });
  });

  describe('debugSetQuestion', () => {
    it('Should restart round with chosen question', () => {
      const { round } = applyDebugAction(FAKE_STATE, { type: 'debugSetQuestion', questionIndex: 1 });

      expect(round).toEqual({ ...FAKE_ROUND, questionIndex: 1, eliminatedTeamIds: [], namedLetters: [], phase: 'spin' });
    });

    it('Should reset round points and keep totals', () => {
      const { scores } = applyDebugAction(FAKE_STATE, { type: 'debugSetQuestion', questionIndex: 1 });

      expect(scores).toEqual({
        'team-1': { total: 1000, round: 0 },
        'team-2': { total: 500, round: 0 },
        'team-3': { total: 0, round: 0 },
      });
    });

    it('Should mark chosen question played instead of previous one', () => {
      const { playedQuestionIndexes } = applyDebugAction(FAKE_STATE, { type: 'debugSetQuestion', questionIndex: 1 });

      expect(playedQuestionIndexes).toEqual([1]);
    });

    it('Should ignore unknown question', () => {
      expect(applyDebugAction(FAKE_STATE, { type: 'debugSetQuestion', questionIndex: 5 })).toBe(FAKE_STATE);
    });
  });

  it('Should make current round the last one', () => {
    expect(applyDebugAction(FAKE_STATE, { type: 'debugMakeLastRound' }).roundCount).toBe(1);
  });

  describe('debugSetScore', () => {
    it('Should set team score', () => {
      const { scores } = applyDebugAction(FAKE_STATE, {
        type: 'debugSetScore',
        teamId: 'team-3',
        score: { total: 2000, round: 500 },
      });

      expect(scores['team-3']).toEqual({ total: 2000, round: 500 });
    });

    it.each([
      ['negative points', 'team-1', { total: -1, round: 0 }],
      ['fractional points', 'team-1', { total: 0, round: 1.5 }],
      ['unknown team', 'team-9', { total: 0, round: 0 }],
    ] satisfies [string, string, { total: number; round: number }][])('Should ignore %s', (_title, teamId, score) => {
      expect(applyDebugAction(FAKE_STATE, { type: 'debugSetScore', teamId, score })).toBe(FAKE_STATE);
    });
  });

  describe('debugSetTurn', () => {
    it('Should give turn to chosen team starting with spin', () => {
      const { round } = applyDebugAction(FAKE_STATE, { type: 'debugSetTurn', teamId: 'team-2' });

      expect([round?.currentTeamId, round?.phase]).toEqual(['team-2', 'spin']);
    });

    it('Should ignore eliminated team', () => {
      expect(applyDebugAction(FAKE_STATE, { type: 'debugSetTurn', teamId: 'team-3' })).toBe(FAKE_STATE);
    });
  });

  describe('debugOpenAllButOne', () => {
    // «НОВЫЙ ГОД» с открытой О: закрыты Н, В, Ы, Й, Г, Д
    it.each([
      [0, ['О', 'В', 'Ы', 'Й', 'Г', 'Д']],
      [0.99, ['О', 'Н', 'В', 'Ы', 'Й', 'Г']],
    ] satisfies [number, string[]][])('Should open all closed letters but one picked by roll %s', (roll, expected) => {
      const { round } = applyDebugAction(FAKE_STATE, { type: 'debugOpenAllButOne', roll });

      expect(round?.namedLetters).toEqual(expected);
    });

    it('Should not change scores, turn and phase', () => {
      const { scores, round } = applyDebugAction(FAKE_STATE, { type: 'debugOpenAllButOne', roll: 0 });

      expect([scores, round?.currentTeamId, round?.phase]).toEqual([FAKE_STATE.scores, 'team-1', 'letter']);
    });

    it('Should ignore round with one closed letter', () => {
      const state: GameState = { ...FAKE_STATE, round: { ...FAKE_ROUND, namedLetters: ['О', 'Н', 'В', 'Ы', 'Й', 'Г'] } };

      expect(applyDebugAction(state, { type: 'debugOpenAllButOne', roll: 0 })).toBe(state);
    });
  });

  describe('debugFinishGame', () => {
    it('Should finish game with all places closed', () => {
      const state = applyDebugAction({ ...FAKE_STATE, revealedPlaceCount: 2 }, { type: 'debugFinishGame' });

      expect([state.stage, state.revealedPlaceCount]).toEqual(['finished', 0]);
    });

    it('Should move round points to totals', () => {
      const { scores } = applyDebugAction(FAKE_STATE, { type: 'debugFinishGame' });

      expect(scores).toEqual({
        'team-1': { total: 1300, round: 0 },
        'team-2': { total: 700, round: 0 },
        'team-3': { total: 0, round: 0 },
      });
    });
  });

  it('Should ignore round actions during setup', () => {
    const state = createInitialState();

    expect(applyDebugAction(state, { type: 'debugMakeLastRound' })).toBe(state);
  });
});
