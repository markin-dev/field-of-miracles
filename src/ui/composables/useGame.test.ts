// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEST_QUESTIONS } from '@/game/questions/testQuestions';
import { createInitialState } from '@/game/createInitialState';
import type { GameState } from '@/game/types';
import { GAME_STORAGE_KEY, HISTORY_STORAGE_KEY, useGame } from './useGame';

const FAKE_STATE: GameState = {
  ...createInitialState(),
  teams: [{ id: 'team-1', name: 'Ёлочки' }],
  nextTeamNumber: 2,
};

const PLAYING_STATE: GameState = {
  ...FAKE_STATE,
  stage: 'playing',
  teams: [
    { id: 'team-1', name: 'Ёлочки' },
    { id: 'team-2', name: 'Снежинки' },
  ],
  nextTeamNumber: 3,
  currentRound: 1,
  round: {
    questionIndex: 0,
    currentTeamId: 'team-1',
    eliminatedTeamIds: [],
    namedLetters: [],
    outcome: null,
    lastSpin: null,
    phase: 'spin',
    prizeTeamIds: [],
    lastSnowball: null,
  },
  playedQuestionIndexes: [0],
  startedTeamIds: ['team-1'],
  scores: { 'team-1': { total: 0, round: 0 }, 'team-2': { total: 0, round: 0 } },
};

const initGame = (stored?: string, storedHistory?: string): ReturnType<typeof useGame> => {
  const game = useGame();

  localStorage.clear();

  if (stored !== undefined) {
    localStorage.setItem(GAME_STORAGE_KEY, stored);
  }

  if (storedHistory !== undefined) {
    localStorage.setItem(HISTORY_STORAGE_KEY, storedHistory);
  }

  game.init();

  return game;
};

afterEach(() => vi.clearAllMocks());

describe('useGame', () => {
  describe('init', () => {
    it('Should read saved state', () => {
      const { state } = initGame(JSON.stringify(FAKE_STATE));

      expect(state.value).toEqual(FAKE_STATE);
    });

    it.each([
      ['nothing saved', undefined],
      ['broken JSON', '{испорчено'],
      ['state of other format', JSON.stringify({ version: 0 })],
    ] satisfies [string, string | undefined][])('Should use initial state when %s', (_title, stored) => {
      const { state } = initGame(stored);

      expect(state.value).toEqual(createInitialState());
    });
  });

  describe('dispatch', () => {
    it('Should apply action to state', () => {
      const { state, dispatch } = initGame();

      dispatch({ type: 'addTeam' });

      expect(state.value.teams).toEqual([{ id: 'team-1', name: '' }]);
    });

    it('Should save new state', () => {
      const { state, dispatch } = initGame();

      dispatch({ type: 'addTeam' });

      expect(localStorage.getItem(GAME_STORAGE_KEY)).toBe(JSON.stringify(state.value));
    });
  });

  describe('undo', () => {
    it('Should restore standings and imports separately after reloading an extended game', () => {
      const initial: GameState = {
        ...PLAYING_STATE,
        roundCount: 1,
        questionSet: { source: { kind: 'test' }, questions: TEST_QUESTIONS.slice(0, 1) },
        scores: { 'team-1': { total: 100, round: 0 }, 'team-2': { total: 0, round: 0 } },
      };

      const game = initGame(JSON.stringify(initial));

      game.dispatch({ type: 'revealWord' });
      game.dispatch({ type: 'finishGame' });
      game.dispatch({ type: 'revealNextPlace' });

      const standings = game.state.value;

      game.dispatch({ type: 'appendQuestions', questions: TEST_QUESTIONS });

      const imported = game.state.value;

      game.dispatch({ type: 'appendQuestions', questions: TEST_QUESTIONS });
      game.dispatch({ type: 'extendGame', additionalRounds: 1, random: { questionRoll: 0, teamRoll: 0 } });
      game.destroy();

      const restored = useGame();

      restored.init();

      const extended = restored.state.value;

      restored.undo();

      const afterUndo = restored.state.value;

      restored.undo();
      restored.destroy();

      expect([extended, afterUndo, restored.state.value]).toEqual([game.state.value, imported, standings]);
    });

    it('Should return state before last action', () => {
      const { state, dispatch, undo } = initGame(JSON.stringify(PLAYING_STATE));

      dispatch({ type: 'passTurn' });
      undo();

      expect(state.value).toEqual(PLAYING_STATE);
    });

    it('Should undo several actions in a row', () => {
      const { state, dispatch, undo } = initGame(JSON.stringify(PLAYING_STATE));

      dispatch({ type: 'passTurn' });
      dispatch({ type: 'passTurn' });
      undo();
      undo();

      expect(state.value.round?.currentTeamId).toBe('team-1');
    });

    it('Should save undone state for board', () => {
      const { dispatch, undo } = initGame(JSON.stringify(PLAYING_STATE));

      dispatch({ type: 'passTurn' });
      undo();

      expect(localStorage.getItem(GAME_STORAGE_KEY)).toBe(JSON.stringify(PLAYING_STATE));
    });

    it('Should undo after reload', () => {
      const first = initGame(JSON.stringify(PLAYING_STATE));

      first.dispatch({ type: 'passTurn' });

      const reloaded = useGame();

      reloaded.init();
      reloaded.undo();

      expect(reloaded.state.value).toEqual(PLAYING_STATE);
    });

    it('Should have nothing to undo after new game', () => {
      const { canUndo, dispatch } = initGame(JSON.stringify(PLAYING_STATE));

      dispatch({ type: 'passTurn' });
      dispatch({ type: 'newGame' });

      expect(canUndo.value).toBe(false);
    });

    it('Should ignore broken history', () => {
      const { canUndo } = initGame(JSON.stringify(PLAYING_STATE), JSON.stringify([PLAYING_STATE, { version: 0 }]));

      expect(canUndo.value).toBe(false);
    });
  });

  describe('storage event', () => {
    it('Should load state changed in other window', () => {
      const { state } = initGame();

      localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(FAKE_STATE));
      window.dispatchEvent(new StorageEvent('storage', { key: GAME_STORAGE_KEY }));

      expect(state.value).toEqual(FAKE_STATE);
    });

    it('Should stop loading after destroy', () => {
      const { state, destroy } = initGame();

      destroy();
      localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(FAKE_STATE));
      window.dispatchEvent(new StorageEvent('storage', { key: GAME_STORAGE_KEY }));

      expect(state.value).toEqual(createInitialState());
    });
  });
});
