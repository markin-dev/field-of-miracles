import { describe, expect, it } from 'vitest';
import { isDebugMode } from './isDebugMode';

describe('isDebugMode', () => {
  it.each([
    ['', false],
    ['?debug', true],
    ['?debug=1', true],
    ['?x=1&debug', true],
    ['?debugger', false],
  ] satisfies [string, boolean][])('Should detect debug mode in "%s"', (search, expected) => {
    expect(isDebugMode(search)).toBe(expected);
  });
});
