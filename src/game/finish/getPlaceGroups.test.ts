import { describe, expect, it } from 'vitest';
import { getPlaceGroups, isPlaceRevealed } from './getPlaceGroups';
import type { Standing } from './getStandings';

const FAKE_STANDINGS: Standing[] = [
  { teamId: 'team-1', place: 1, total: 700 },
  { teamId: 'team-2', place: 1, total: 700 },
  { teamId: 'team-3', place: 3, total: 300 },
];

describe('getPlaceGroups', () => {
  it('Should group teams sharing a place from top to bottom', () => {
    const groups = getPlaceGroups(FAKE_STANDINGS);

    expect(groups.map(({ place, standings }) => [place, standings.map(({ teamId }) => teamId)])).toEqual([
      [1, ['team-1', 'team-2']],
      [3, ['team-3']],
    ]);
  });
});

describe('isPlaceRevealed', () => {
  it.each([
    [0, [false, false, false]],
    [1, [false, false, true]],
    [3, [true, true, true]],
  ] satisfies [number, boolean[]][])('Should reveal places from the bottom when %s are open', (revealedPlaceCount, expected) => {
    const revealed = [0, 1, 2].map((groupIndex) => isPlaceRevealed({ groupIndex, groupCount: 3, revealedPlaceCount }));

    expect(revealed).toEqual(expected);
  });
});
