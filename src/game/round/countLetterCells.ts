import { normalizeLetter } from './normalizeLetter';

// Сколько клеток откроет названная буква: «Е» считает и Е, и Ё
export const countLetterCells = ({ answer, letter }: { answer: string; letter: string }): number =>
  [...answer].filter((answerLetter) => normalizeLetter(answerLetter) === letter).length;
