import { describe, expect, it } from 'vitest';
import { getCrackleTimes, MIN_CLICK_GAP_MS } from './getCrackleTimes';

const SECTOR_COUNT = 17;
const DURATION_MS = 6000;

// Как настоящее вращение: 5 оборотов с хвостом
const REAL_SPIN_TIMES = getCrackleTimes({
  fromRotation: 40,
  toRotation: 40 + 5 * 360 + 123,
  sectorCount: SECTOR_COUNT,
  durationMs: DURATION_MS,
});

const getGaps = (times: number[]): number[] => times.slice(1).map((time, index) => time - (times[index] ?? 0));

describe('getCrackleTimes', () => {
  it('Should click once per passed sector boundary', () => {
    const times = getCrackleTimes({ fromRotation: 10, toRotation: 370, sectorCount: 4, durationMs: DURATION_MS });

    expect(times).toHaveLength(4);
  });

  it('Should click at the very end when wheel stops on boundary', () => {
    const times = getCrackleTimes({ fromRotation: 0, toRotation: 90, sectorCount: 4, durationMs: 1000 });

    expect(times.map(Math.round)).toEqual([1000]);
  });

  it('Should not click when wheel does not move', () => {
    expect(getCrackleTimes({ fromRotation: 100, toRotation: 100, sectorCount: 4, durationMs: 1000 })).toEqual([]);
  });

  it('Should slow clicks down towards the stop', () => {
    const gaps = getGaps(REAL_SPIN_TIMES);

    expect((gaps.at(-1) ?? 0) > (gaps[0] ?? 0)).toBe(true);
  });

  it('Should not click after the wheel stops', () => {
    expect(Math.max(...REAL_SPIN_TIMES)).toBeLessThanOrEqual(DURATION_MS);
  });

  it('Should merge clicks closer than minimal gap', () => {
    expect(Math.min(...getGaps(REAL_SPIN_TIMES))).toBeGreaterThanOrEqual(MIN_CLICK_GAP_MS);
  });

  it('Should end clicks with shorter spin when wheel is faster', () => {
    const times = getCrackleTimes({ fromRotation: 40, toRotation: 2000, sectorCount: SECTOR_COUNT, durationMs: 1200 });

    expect(Math.max(...times)).toBeLessThanOrEqual(1200);
  });
});
