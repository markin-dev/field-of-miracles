import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundState } from '@/game/types';
import { isRoundJustWon } from './isRoundJustWon';

const FAKE_ROUND: RoundState = {
  questionIndex: 0,
  currentTeamId: 'team-1',
  eliminatedTeamIds: [],
  namedLetters: [],
  outcome: null,
  lastSpin: null,
  phase: 'letter',
  prizeTeamIds: [],
  lastSnowball: null,
};

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  currentRound: 1,
  round: FAKE_ROUND,
};

const WON_STATE: GameState = { ...FAKE_STATE, round: { ...FAKE_ROUND, outcome: { kind: 'won', teamId: 'team-1' } } };
const NO_WINNER_STATE: GameState = { ...FAKE_STATE, round: { ...FAKE_ROUND, outcome: { kind: 'noWinner' } } };

const NEXT_ROUND_WON_STATE: GameState = {
  ...WON_STATE,
  currentRound: 2,
  round: { ...FAKE_ROUND, questionIndex: 3, outcome: { kind: 'won', teamId: 'team-1' } },
};

describe('isRoundJustWon', () => {
  it.each([
    ['word guessed in this round', FAKE_STATE, WON_STATE, true],
    ['round ended without winner', FAKE_STATE, NO_WINNER_STATE, false],
    ['undo of the guess', WON_STATE, FAKE_STATE, false],
    ['nothing changed after win', WON_STATE, WON_STATE, false],
    ['another round already won', FAKE_STATE, NEXT_ROUND_WON_STATE, false],
  ] satisfies [string, GameState, GameState, boolean][])('Should handle %s', (_, previous, next, expected) => {
    expect(isRoundJustWon({ previous, next })).toBe(expected);
  });
});
