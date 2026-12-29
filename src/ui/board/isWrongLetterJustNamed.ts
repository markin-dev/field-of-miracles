import { countLetterCells } from '@/game/round/countLetterCells';
import type { GameState } from '@/game/types';

type RoundChange = {
  previous: GameState;
  next: GameState;
};

// Буква, которой нет в слове, только что названа — табло показывает надпись (спека 013, FR-1).
// Тот же раунд и только шаг вперёд: отмена, перезагрузка и новый раунд надпись не запускают
export const isWrongLetterJustNamed = ({ previous, next }: RoundChange): boolean => {
  const previousRound = previous.round;
  const nextRound = next.round;

  if (
    previousRound === null ||
    nextRound === null ||
    previous.stage !== 'playing' ||
    next.stage !== 'playing' ||
    previous.currentRound !== next.currentRound ||
    previousRound.questionIndex !== nextRound.questionIndex ||
    nextRound.namedLetters.length <= previousRound.namedLetters.length
  ) {
    return false;
  }

  const letter = nextRound.namedLetters.at(-1);

  if (letter === undefined) {
    return false;
  }

  const answer = next.questionSet.questions[nextRound.questionIndex]?.answer ?? '';

  return countLetterCells({ answer, letter }) === 0;
};
