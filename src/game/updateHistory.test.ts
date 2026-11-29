import { describe, expect, it } from 'vitest';
import { createInitialState } from './createInitialState';
import type { GameState } from './types';
import { updateHistory } from './updateHistory';

const SETUP_STATE: GameState = createInitialState();

const PLAYING_STATE: GameState = {
  ...SETUP_STATE,
  stage: 'playing',
  currentRound: 1,
};

const NEXT_STATE: GameState = { ...PLAYING_STATE, spinCount: 1 };
const FINISHED_STATE: GameState = { ...PLAYING_STATE, stage: 'finished' };

describe('updateHistory', () => {
  it('Should add previous state during game', () => {
    expect(updateHistory({ history: [SETUP_STATE], previous: PLAYING_STATE, next: NEXT_STATE })).toEqual([SETUP_STATE, PLAYING_STATE]);
  });

  it('Should keep history when action changed nothing', () => {
    const history = [PLAYING_STATE];

    expect(updateHistory({ history, previous: NEXT_STATE, next: NEXT_STATE })).toBe(history);
  });

  it.each([
    ['game is started', SETUP_STATE, PLAYING_STATE],
    ['new game is started', PLAYING_STATE, SETUP_STATE],
    ['setup changes', SETUP_STATE, { ...SETUP_STATE, roundCount: 2 }],
  ] satisfies [string, GameState, GameState][])('Should clear history when %s', (_title, previous, next) => {
    expect(updateHistory({ history: [PLAYING_STATE], previous, next })).toEqual([]);
  });

  it('Should record finishing game', () => {
    expect(updateHistory({ history: [], previous: PLAYING_STATE, next: FINISHED_STATE })).toEqual([PLAYING_STATE]);
  });

  it('Should keep only last 50 states', () => {
    const history = Array.from({ length: 50 }, (_, index) => ({ ...PLAYING_STATE, spinCount: index }));

    expect(updateHistory({ history, previous: PLAYING_STATE, next: NEXT_STATE })).toHaveLength(50);
  });
});
