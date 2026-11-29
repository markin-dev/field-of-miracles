import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundRandom } from '@/game/types';
import { startRound } from './startRound';

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  teams: [
    { id: 'team-1', name: 'Ёлочки' },
    { id: 'team-2', name: 'Снежинки' },
    { id: 'team-3', name: 'Шишки' },
  ],
  nextTeamNumber: 4,
  currentRound: 1,
};

const ROLLS: RoundRandom[] = [
  { questionRoll: 0.9, teamRoll: 0.9 },
  { questionRoll: 0, teamRoll: 0 },
  { questionRoll: 0.5, teamRoll: 0.5 },
  { questionRoll: 0.99, teamRoll: 0.1 },
  { questionRoll: 0.2, teamRoll: 0.7 },
];

const playRounds = (randoms: RoundRandom[]): GameState[] =>
  randoms.reduce<GameState[]>((states, random) => {
    const previous = states.at(-1) ?? FAKE_STATE;

    return [...states, startRound({ state: previous, random })];
  }, []);

describe('startRound', () => {
  it('Should start round with clean state', () => {
    const { round } = startRound({ state: FAKE_STATE, random: { questionRoll: 0, teamRoll: 0 } });

    expect(round).toEqual({
      questionIndex: 0,
      currentTeamId: 'team-1',
      eliminatedTeamIds: [],
      namedLetters: [],
      outcome: null,
      lastSpin: null,
      phase: 'spin',
      prizeTeamIds: [],
      lastSnowball: null,
    });
  });

  it('Should play every question once in 5 rounds', () => {
    const questionIndexes = playRounds(ROLLS).map(({ round }) => round?.questionIndex);

    expect([...questionIndexes].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('Should let every team start once in 3 rounds', () => {
    const startingTeams = playRounds(ROLLS.slice(0, 3)).map(({ round }) => round?.currentTeamId);

    expect([...startingTeams].sort()).toEqual(['team-1', 'team-2', 'team-3']);
  });

  it('Should start new cycle of starting teams after everyone started', () => {
    const fourthRound = playRounds(ROLLS.slice(0, 4)).at(-1);

    expect(fourthRound?.startedTeamIds).toHaveLength(1);
  });

  it('Should keep state when questions are over', () => {
    const state: GameState = { ...FAKE_STATE, playedQuestionIndexes: [0, 1, 2, 3, 4] };

    expect(startRound({ state, random: { questionRoll: 0, teamRoll: 0 } })).toBe(state);
  });
});
