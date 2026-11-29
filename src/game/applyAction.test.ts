import { describe, expect, it } from 'vitest';
import { applyAction } from './applyAction';
import { createInitialState } from './createInitialState';
import type { GameAction, GameState, RoundRandom, RoundState } from './types';

const FAKE_RANDOM: RoundRandom = { questionRoll: 0, teamRoll: 0 };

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

const PLAYING_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  teams: [
    { id: 'team-1', name: 'Ёлочки' },
    { id: 'team-2', name: 'Снежинки' },
  ],
  nextTeamNumber: 3,
  roundCount: 2,
  currentRound: 1,
  round: FAKE_ROUND,
  playedQuestionIndexes: [0],
  startedTeamIds: ['team-1'],
};

const ROUND_OVER_STATE: GameState = {
  ...PLAYING_STATE,
  round: { ...FAKE_ROUND, outcome: { kind: 'won', teamId: 'team-1' } },
};

const LAST_ROUND_OVER_STATE: GameState = {
  ...ROUND_OVER_STATE,
  currentRound: 2,
};

const FINISHED_STATE: GameState = {
  ...LAST_ROUND_OVER_STATE,
  stage: 'finished',
};

describe('applyAction', () => {
  describe('setup', () => {
    it('Should apply setup action', () => {
      const state = applyAction(createInitialState(), { type: 'addTeam' });

      expect(state.teams).toHaveLength(1);
    });
  });

  describe('round actions', () => {
    it('Should apply round action during game', () => {
      const state = applyAction(PLAYING_STATE, { type: 'passTurn' });

      expect(state.round?.currentTeamId).toBe('team-2');
    });
  });

  describe('nextRound', () => {
    it('Should start next round after round is over', () => {
      const state = applyAction(ROUND_OVER_STATE, { type: 'nextRound', random: FAKE_RANDOM });

      expect([state.currentRound, state.round?.outcome, state.playedQuestionIndexes]).toEqual([2, null, [0, 1]]);
    });

    it.each([
      ['round is not over', PLAYING_STATE],
      ['last round is over', LAST_ROUND_OVER_STATE],
    ] satisfies [string, GameState][])('Should keep state when %s', (_title, state) => {
      expect(applyAction(state, { type: 'nextRound', random: FAKE_RANDOM })).toBe(state);
    });
  });

  describe('finishGame', () => {
    it('Should finish game after last round', () => {
      const state = applyAction(LAST_ROUND_OVER_STATE, { type: 'finishGame' });

      expect(state.stage).toBe('finished');
    });

    it.each([
      ['round is not over', PLAYING_STATE],
      ['rounds remain', ROUND_OVER_STATE],
    ] satisfies [string, GameState][])('Should keep state when %s', (_title, state) => {
      expect(applyAction(state, { type: 'finishGame' })).toBe(state);
    });
  });

  describe('newGame', () => {
    it.each([
      ['game', PLAYING_STATE],
      ['finished game', FINISHED_STATE],
    ] satisfies [string, GameState][])('Should return from %s to setup keeping teams, questions and round count', (_title, state) => {
      expect(applyAction(state, { type: 'newGame' })).toEqual({
        ...state,
        stage: 'setup',
        currentRound: 0,
        round: null,
        playedQuestionIndexes: [],
        startedTeamIds: [],
        scores: {},
      });
    });
  });

  describe('during game', () => {
    it.each([
      [{ type: 'addTeam' }],
      [{ type: 'renameTeam', teamId: 'team-1', name: 'Шишки' }],
      [{ type: 'removeTeam', teamId: 'team-1' }],
      [{ type: 'setQuestions', questionSet: { source: { kind: 'test' }, questions: [] } }],
      [{ type: 'setRoundCount', roundCount: 1 }],
      [{ type: 'startGame', random: FAKE_RANDOM }],
    ] satisfies [GameAction][])('Should ignore setup action %o', (action) => {
      expect(applyAction(PLAYING_STATE, action)).toBe(PLAYING_STATE);
    });
  });

  describe('finished game', () => {
    it.each([
      [{ type: 'passTurn' }],
      [{ type: 'nextRound', random: FAKE_RANDOM }],
      [{ type: 'addTeam' }],
    ] satisfies [GameAction][])('Should ignore %o', (action) => {
      expect(applyAction(FINISHED_STATE, action)).toBe(FINISHED_STATE);
    });

    // Админская панель (спека 007, FR-7)
    it('Should quick start new game', () => {
      const state = applyAction(FINISHED_STATE, { type: 'debugQuickStart', teamNames: ['А', 'Б'], random: FAKE_RANDOM });

      expect([state.stage, state.currentRound]).toEqual(['playing', 1]);
    });
  });

  it('Should quick start from setup', () => {
    const state = applyAction(createInitialState(), { type: 'debugQuickStart', teamNames: ['А', 'Б'], random: FAKE_RANDOM });

    expect(state.stage).toBe('playing');
  });
});
