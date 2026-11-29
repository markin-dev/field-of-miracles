import { describe, expect, it } from 'vitest';
import { getFlipDelays } from './getFlipDelays';

const STEP_MS = 150;
const CURRENT_DELAYS: Record<number, number> = { 2: 0 };

describe('getFlipDelays', () => {
  it('Should flip new open cells left to right with a step', () => {
    const delays = getFlipDelays({
      current: CURRENT_DELAYS,
      isSameRound: true,
      previousOpen: [2],
      nextOpen: [2, 7, 4],
      stepMs: STEP_MS,
    });

    expect(delays).toEqual({ 4: 0, 7: 150 });
  });

  it('Should flip nothing in another round', () => {
    const delays = getFlipDelays({
      current: CURRENT_DELAYS,
      isSameRound: false,
      previousOpen: [],
      nextOpen: [1, 2],
      stepMs: STEP_MS,
    });

    expect(delays).toEqual({});
  });

  it('Should keep current delays when cells were closed by undo', () => {
    const delays = getFlipDelays({
      current: CURRENT_DELAYS,
      isSameRound: true,
      previousOpen: [2, 5],
      nextOpen: [2],
      stepMs: STEP_MS,
    });

    expect(delays).toBe(CURRENT_DELAYS);
  });
});
