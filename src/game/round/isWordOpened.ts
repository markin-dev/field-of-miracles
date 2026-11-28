import { normalizeLetter } from './normalizeLetter';

export const isWordOpened = ({ answer, namedLetters }: { answer: string; namedLetters: string[] }): boolean =>
  [...answer.replace(/[^А-ЯЁ]/g, '')].every((letter) => namedLetters.includes(normalizeLetter(letter)));
