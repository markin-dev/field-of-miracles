import { describe, expect, it } from 'vitest';
import type { Sector, Spin } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import { getSectorColors, getSectorLabel, getSpinLabel } from './sectorView';

describe('getSectorLabel', () => {
  it.each([
    [{ kind: 'points', value: 750 }, '750'],
    [{ kind: 'bankrupt' }, 'БАНКРОТ'],
    [{ kind: 'double' }, '×2'],
    [{ kind: 'snowball' }, 'СНЕЖОК'],
  ] satisfies [Sector, string][])('Should label %o as "%s"', (sector, expected) => {
    expect(getSectorLabel(sector)).toBe(expected);
  });
});

describe('getSpinLabel', () => {
  it.each([
    [{ id: 1, sectorIndex: 0, offsetRoll: 0, turnsRoll: 0, teamId: 'team-1' }, '500'],
    [{ id: 1, sectorIndex: 1, offsetRoll: 0, turnsRoll: 0, teamId: 'team-1' }, 'БАНКРОТ'],
    [null, ''],
  ] satisfies [Spin | null, string][])('Should label spin %o as "%s"', (spin, expected) => {
    expect(getSpinLabel(spin)).toBe(expected);
  });
});

describe('getSectorColors', () => {
  // По кругу: последний сектор соседствует с первым (спека 006, AC-12)
  it('Should paint neighbouring points sectors in different colors', () => {
    const hasSameNeighbours = WHEEL_SECTORS.some((sector, index) => {
      const nextIndex = (index + 1) % WHEEL_SECTORS.length;
      const next = WHEEL_SECTORS[nextIndex];

      return (
        sector.kind === 'points' &&
        next.kind === 'points' &&
        getSectorColors({ sector, index }).fill === getSectorColors({ sector: next, index: nextIndex }).fill
      );
    });

    expect(hasSameNeighbours).toBe(false);
  });
});
