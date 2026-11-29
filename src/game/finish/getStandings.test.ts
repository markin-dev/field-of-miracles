import { describe, expect, it } from 'vitest';
import type { Team, TeamScore } from '@/game/types';
import { getStandings } from './getStandings';

const FAKE_TEAMS: Team[] = [
  { id: 'team-1', name: 'Ёлочки' },
  { id: 'team-2', name: 'Шишки' },
  { id: 'team-3', name: 'Снежинки' },
  { id: 'team-4', name: 'Хлопушки' },
];

const scoresOf = (totals: number[]): Record<string, TeamScore> =>
  Object.fromEntries(totals.map((total, index) => [`team-${index + 1}`, { total, round: 0 }]));

describe('getStandings', () => {
  it.each([
    [[100, 500, 900, 500], [['team-3', 1], ['team-2', 2], ['team-4', 2], ['team-1', 4]]],
    [[700, 300, 700, 0], [['team-1', 1], ['team-3', 1], ['team-2', 3], ['team-4', 4]]],
    [[0, 0, 0, 0], [['team-1', 1], ['team-2', 1], ['team-3', 1], ['team-4', 1]]],
  ] satisfies [number[], [string, number][]][])('Should place teams with totals %o', (totals, expected) => {
    const standings = getStandings({ teams: FAKE_TEAMS, scores: scoresOf(totals) });

    expect(standings.map(({ teamId, place }) => [teamId, place])).toEqual(expected);
  });
});
