import { describe, expect, it } from 'vitest';
import { isWordOpened } from './isWordOpened';

describe('isWordOpened', () => {
  it.each([
    ['ЁЛКА', ['Е', 'Л', 'К', 'А'], true],
    ['ЁЛКА', ['Л', 'К', 'А'], false],
    ['ЖАР-ПТИЦА', ['Ж', 'А', 'Р', 'П', 'Т', 'И', 'Ц'], true],
    ['НОВЫЙ ГОД', ['Н', 'О', 'В', 'Ы', 'Й', 'Г', 'Д'], true],
  ] satisfies [string, string[], boolean][])('Should check "%s" with letters %j', (answer, namedLetters, expected) => {
    expect(isWordOpened({ answer, namedLetters })).toBe(expected);
  });
});
