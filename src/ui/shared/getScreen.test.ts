import { describe, expect, it } from 'vitest';
import { getScreen, type Screen } from './getScreen';

describe('getScreen', () => {
  it.each([
    ['#/board', 'board'],
    ['', 'pult'],
    ['#/', 'pult'],
    ['#/unknown', 'pult'],
  ] satisfies [string, Screen][])('Should return screen for hash "%s"', (hash, expected) => {
    expect(getScreen(hash)).toBe(expected);
  });
});
