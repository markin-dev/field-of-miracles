import { describe, expect, it } from 'vitest';
import type { Sector } from '@/game/types';
import type { SoundName } from '@/platform/audio/types';
import { getSectorSound } from './getSectorSound';

describe('getSectorSound', () => {
  it.each([
    [{ kind: 'bankrupt' }, 'bankrupt'],
    [{ kind: 'zero' }, 'miss'],
    [{ kind: 'double' }, 'magic'],
    [{ kind: 'plus' }, 'magic'],
    [{ kind: 'prize' }, 'magic'],
    [{ kind: 'snowball' }, 'magic'],
    [{ kind: 'points', value: 500 }, null],
  ] satisfies [Sector, SoundName | null][])('Should play right sound for %o', (sector, expected) => {
    expect(getSectorSound(sector)).toBe(expected);
  });
});
