import { describe, expect, it } from 'vitest';
import { countLetters } from './countLetters';

describe('countLetters', () => {
  it.each([
    ['ЁЛКА', 4],
    ['НОВЫЙ ГОД', 8],
    ['ЖАР-ПТИЦА', 8],
  ] satisfies [string, number][])('Should count letters in "%s"', (answer, expected) => {
    expect(countLetters(answer)).toBe(expected);
  });
});
