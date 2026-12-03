import { describe, expect, it } from 'vitest';
import { getBezierTime, type BezierCurve } from './getBezierTime';
import { SPIN_EASING } from './wheelTiming';

const LINEAR: BezierCurve = [0, 0, 1, 1];

describe('getBezierTime', () => {
  it.each([
    [0, 0],
    [1, 1],
  ] satisfies [number, number][])('Should return %s of time at %s of path on curve ends', (progress, expected) => {
    expect(getBezierTime({ curve: SPIN_EASING, progress })).toBeCloseTo(expected, 5);
  });

  it('Should return same time as path on linear curve', () => {
    expect(getBezierTime({ curve: LINEAR, progress: 0.3 })).toBeCloseTo(0.3, 5);
  });

  it('Should pass half of path in less than fifth of time on spin curve', () => {
    expect(getBezierTime({ curve: SPIN_EASING, progress: 0.5 })).toBeLessThan(0.2);
  });
});
