import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBellPlaybackRate } from './getBellPlaybackRate';

afterEach(() => vi.clearAllMocks());

describe('getBellPlaybackRate', () => {
  it.each([
    [0, 1],
    [1, 2 ** (2 / 12)],
    [2, 2 ** (4 / 12)],
    [5, 2],
  ])('Should play bell step %s at the expected rate', (step, rate) => {
    expect(getBellPlaybackRate(step)).toBeCloseTo(rate);
  });
});
