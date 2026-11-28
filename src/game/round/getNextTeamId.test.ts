import { describe, expect, it } from 'vitest';
import type { Team } from '@/game/types';
import { getNextTeamId } from './getNextTeamId';

const FAKE_TEAMS: Team[] = [
  { id: 'team-1', name: 'Ёлочки' },
  { id: 'team-2', name: 'Снежинки' },
  { id: 'team-3', name: 'Шишки' },
];

type NextTeamCase = {
  title: string;
  currentTeamId: string;
  eliminatedTeamIds: string[];
  expected: string | null;
};

describe('getNextTeamId', () => {
  it.each([
    { title: 'next team', currentTeamId: 'team-1', eliminatedTeamIds: [], expected: 'team-2' },
    { title: 'first team after last', currentTeamId: 'team-3', eliminatedTeamIds: [], expected: 'team-1' },
    { title: 'team after eliminated one', currentTeamId: 'team-1', eliminatedTeamIds: ['team-2'], expected: 'team-3' },
    { title: 'other team when current is eliminated', currentTeamId: 'team-2', eliminatedTeamIds: ['team-2'], expected: 'team-3' },
    { title: 'null when others are eliminated', currentTeamId: 'team-1', eliminatedTeamIds: ['team-2', 'team-3'], expected: null },
    { title: 'null when everyone is eliminated', currentTeamId: 'team-1', eliminatedTeamIds: ['team-1', 'team-2', 'team-3'], expected: null },
  ] satisfies NextTeamCase[])('Should return $title', ({ currentTeamId, eliminatedTeamIds, expected }) => {
    expect(getNextTeamId({ teams: FAKE_TEAMS, currentTeamId, eliminatedTeamIds })).toBe(expected);
  });
});
