import { describe, expect, it } from 'vitest';
import { getWordCells } from './getWordCells';

describe('getWordCells', () => {
  it('Should split words and number letters through all words', () => {
    const cells = getWordCells({ answer: 'НОВЫЙ ГОД', namedLetters: [], isRevealed: false });

    expect(cells.map((word) => word.map((cell) => (cell.kind === 'letter' ? cell.number : '-')))).toEqual([
      [1, 2, 3, 4, 5],
      [6, 7, 8],
    ]);
  });

  it('Should keep hyphen as cell without number', () => {
    const cells = getWordCells({ answer: 'ЖАР-ПТИЦА', namedLetters: [], isRevealed: false });

    expect(cells[0][3]).toEqual({ kind: 'hyphen' });
  });

  it('Should open every cell of named letter', () => {
    const cells = getWordCells({ answer: 'НОВЫЙ ГОД', namedLetters: ['О'], isRevealed: false });

    expect(cells.flat().filter((cell) => cell.kind === 'letter' && cell.isOpen)).toHaveLength(2);
  });

  it('Should open Ё when Е is named and keep letter Ё', () => {
    const [[firstCell]] = getWordCells({ answer: 'ЁЛКА', namedLetters: ['Е'], isRevealed: false });

    expect(firstCell).toEqual({ kind: 'letter', number: 1, letter: 'Ё', isOpen: true });
  });

  it('Should open all cells when word is revealed', () => {
    const cells = getWordCells({ answer: 'ЁЛКА', namedLetters: [], isRevealed: true });

    expect(cells.flat().every((cell) => cell.kind === 'letter' && cell.isOpen)).toBe(true);
  });
});
