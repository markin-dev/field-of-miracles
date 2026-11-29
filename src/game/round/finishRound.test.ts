import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState } from '@/game/types';
import { finishRound } from './finishRound';

const FAKE_STATE: GameState = {
  ...createInitialState(),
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
    phase: 'letter',
    prizeTeamIds: [],
    lastSnowball: null,
  },
  scores: {
    'team-1': { total: 1000, round: 300 },
    'team-2': { total: 200, round: 450 },
  },
};

describe('finishRound', () => {
  it('Should give word bonus to winner and move round points to totals', () => {
    const { scores } = finishRound({ state: FAKE_STATE, outcome: { kind: 'won', teamId: 'team-1' } });

    expect(scores).toEqual({
      'team-1': { total: 2300, round: 0 },
      'team-2': { total: 650, round: 0 },
    });
  });

  it('Should move round points to totals without bonus when nobody won', () => {
    const { scores } = finishRound({ state: FAKE_STATE, outcome: { kind: 'noWinner' } });

    expect(scores).toEqual({
      'team-1': { total: 1300, round: 0 },
      'team-2': { total: 650, round: 0 },
    });
  });

  it('Should record outcome in round', () => {
    const { round } = finishRound({ state: FAKE_STATE, outcome: { kind: 'noWinner' } });

    expect(round?.outcome).toEqual({ kind: 'noWinner' });
  });
});
