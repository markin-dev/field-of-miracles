import { normalizeLetter } from './normalizeLetter';

export type WordCell =
  // letter — как в ответе (Ё остаётся Ё); number — сквозной номер буквы для сектора «Плюс»
  { kind: 'letter'; number: number; letter: string; isOpen: boolean } | { kind: 'hyphen' };

type WordCellsParams = {
  answer: string;
  namedLetters: string[];
  // Раунд закончен — слово открыто целиком
  isRevealed: boolean;
};

export const getWordCells = ({ answer, namedLetters, isRevealed }: WordCellsParams): WordCell[][] => {
  const counter = { number: 0 };

  return answer.split(' ').map((word) =>
    [...word].map((char): WordCell => {
      if (char === '-') {
        return { kind: 'hyphen' };
      }

      counter.number += 1;

      return {
        kind: 'letter',
        number: counter.number,
        letter: char,
        isOpen: isRevealed || namedLetters.includes(normalizeLetter(char)),
      };
    }),
  );
};
