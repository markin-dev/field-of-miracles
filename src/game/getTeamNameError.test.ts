import { describe, expect, it } from 'vitest';
import { getTeamNameError } from './getTeamNameError';
import type { Team } from './types';

const FAKE_TEAMS: Team[] = [
  { id: 'team-1', name: 'Ёлочки' },
  { id: 'team-2', name: 'Снежинки' },
];

describe('getTeamNameError', () => {
  it.each([
    ['Шишки', null],
    ['  Шишки  ', null],
    ['Ёлочки', null],
    ['', 'Введите название'],
    ['   ', 'Введите название'],
    ['А'.repeat(20), null],
    ['А'.repeat(21), 'Не больше 20 символов'],
    ['снежинки', 'Такое название уже есть'],
    [' Снежинки ', 'Такое название уже есть'],
  ] satisfies [string, string | null][])('Should return error for name "%s" of first team', (name, expected) => {
    expect(getTeamNameError({ name, teamId: 'team-1', teams: FAKE_TEAMS })).toBe(expected);
  });
});
