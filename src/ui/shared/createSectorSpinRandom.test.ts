import { describe, expect, it } from 'vitest';
import { pickIndex } from '@/game/round/pickIndex';
import { WHEEL_SECTORS } from '@/game/wheel';
import { createSectorSpinRandom } from './createSectorSpinRandom';

describe('createSectorSpinRandom', () => {
  it('Should land on every chosen sector', () => {
    const landed = WHEEL_SECTORS.map((_, index) =>
      pickIndex({ roll: createSectorSpinRandom(index).sectorRoll, length: WHEEL_SECTORS.length }),
    );

    expect(landed).toEqual(WHEEL_SECTORS.map((_, index) => index));
  });
});
