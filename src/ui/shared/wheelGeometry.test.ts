import { describe, expect, it } from 'vitest';
import type { Spin } from '@/game/types';
import { getSectorAtRotation, getWheelRotation } from './wheelGeometry';

const SECTOR_COUNT = 17;
const ROLLS = [0, 0.37, 0.5, 0.99, 1];
const PREVIOUS_ROTATIONS = [0, 123.4, 5000];

type RotationCase = {
  spin: Spin;
  previousRotation: number;
};

const CASES: RotationCase[] = Array.from({ length: SECTOR_COUNT }, (_, sectorIndex) => sectorIndex).flatMap((sectorIndex) =>
  ROLLS.flatMap((offsetRoll) =>
    ROLLS.flatMap((turnsRoll) =>
      PREVIOUS_ROTATIONS.map((previousRotation) => ({
        spin: { id: 1, sectorIndex, offsetRoll, turnsRoll, teamId: 'team-1' },
        previousRotation,
      })),
    ),
  ),
);

describe('getWheelRotation', () => {
  it('Should stop wheel with pointer on spun sector', () => {
    const mismatches = CASES.filter(({ spin, previousRotation }) => {
      const rotation = getWheelRotation({ spin, sectorCount: SECTOR_COUNT, previousRotation });

      return getSectorAtRotation({ rotation, sectorCount: SECTOR_COUNT }) !== spin.sectorIndex;
    });

    expect(mismatches).toEqual([]);
  });

  it('Should turn wheel forward by 4 to 7 full turns', () => {
    const turns = CASES.map(
      ({ spin, previousRotation }) =>
        (getWheelRotation({ spin, sectorCount: SECTOR_COUNT, previousRotation }) - previousRotation) / 360,
    );

    expect(turns.every((turn) => turn >= 4 && turn < 7)).toBe(true);
  });
});

describe('getSectorAtRotation', () => {
  it.each([
    [0, 0],
    [-10, 0],
    [-25, 1],
    [10, 16],
    [-370, 0],
  ] satisfies [number, number][])('Should find sector under pointer at rotation %s', (rotation, expected) => {
    expect(getSectorAtRotation({ rotation, sectorCount: SECTOR_COUNT })).toBe(expected);
  });
});
