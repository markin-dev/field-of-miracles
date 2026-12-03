import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState } from '@/game/types';
import { isWinnerSoundCancelled } from './isWinnerSoundCancelled';

const GROUP_COUNT = 3;
const SETUP_STATE = createInitialState();
const FINISHED_STATE: GameState = { ...SETUP_STATE, stage: 'finished', revealedPlaceCount: 2 };
const WINNER_STATE: GameState = { ...FINISHED_STATE, revealedPlaceCount: 3 };

afterEach(() => vi.clearAllMocks());

describe('isWinnerSoundCancelled', () => {
  it.each([
    ['winner was undone', WINNER_STATE, FINISHED_STATE, true],
    ['game was reset', WINNER_STATE, SETUP_STATE, true],
    ['winner is still shown', WINNER_STATE, WINNER_STATE, false],
    ['winner has not appeared', FINISHED_STATE, SETUP_STATE, false],
  ] satisfies [string, GameState, GameState, boolean][])('Should handle when %s', (_, previous, next, expected) => {
    expect(isWinnerSoundCancelled({ previous, next, groupCount: GROUP_COUNT })).toBe(expected);
  });
});
