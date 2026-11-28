import { describe, expect, it } from 'vitest';
import { normalizeAnswer } from './normalizeAnswer';

describe('normalizeAnswer', () => {
  it.each([
    ['снеговик', 'СНЕГОВИК'],
    ['  новый   год ', 'НОВЫЙ ГОД'],
    ['жар - птица', 'ЖАР-ПТИЦА'],
    ['ёлка', 'ЁЛКА'],
    ['новый\tгод', 'НОВЫЙ ГОД'],
  ] satisfies [string, string][])('Should normalize "%s"', (raw, expected) => {
    expect(normalizeAnswer(raw)).toBe(expected);
  });
});
