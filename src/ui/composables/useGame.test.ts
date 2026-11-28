// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState } from '@/game/types';
import { GAME_STORAGE_KEY, useGame } from './useGame';

const FAKE_STATE: GameState = {
  ...createInitialState(),
  teams: [{ id: 'team-1', name: 'Ёлочки' }],
  nextTeamNumber: 2,
};

const initGame = (stored?: string): ReturnType<typeof useGame> => {
  const game = useGame();

  localStorage.clear();

  if (stored !== undefined) {
    localStorage.setItem(GAME_STORAGE_KEY, stored);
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
