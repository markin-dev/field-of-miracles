import { countLetterCells } from '@/game/round/countLetterCells';
import type { GameState, RoundState } from '@/game/types';
import type { SoundCue } from '@/platform/audio/types';
import { getBellSounds } from './getBellSounds';

type RoundChange = {
  previous: GameState;
  next: GameState;
};

const getLetterSounds = ({ previous, next, answer }: { previous: RoundState; next: RoundState; answer: string }): SoundCue[] => {
  const letter = next.namedLetters.at(-1);

  if (next.namedLetters.length <= previous.namedLetters.length || letter === undefined) {
    return [];
  }

  const cellCount = countLetterCells({ answer, letter });

  if (cellCount === 0) {
    return [{ name: 'miss', delayMs: 0 }];
  }

  return getBellSounds(cellCount);
};

// Выбыла команда, но не за приз — значит, назвала слово неверно
const isWrongWord = ({ previous, next }: { previous: RoundState; next: RoundState }): boolean =>
  next.eliminatedTeamIds.length > previous.eliminatedTeamIds.length && next.prizeTeamIds.length === previous.prizeTeamIds.length;

// Звуки раунда по разнице показанных состояний (спека 009, FR-2…FR-5).
// Сравнивается только тот же раунд и только шаг вперёд: отмена даёт обратную разницу, перезагрузка — первый показ без разницы
export const getRoundSounds = ({ previous, next }: RoundChange): SoundCue[] => {
  const previousRound = previous.round;
  const nextRound = next.round;

  if (
    previousRound === null ||
    nextRound === null ||
    previous.stage !== 'playing' ||
    next.stage !== 'playing' ||
    previous.currentRound !== next.currentRound ||
    previousRound.questionIndex !== nextRound.questionIndex
  ) {
    return [];
  }

  const answer = next.questionSet.questions[nextRound.questionIndex]?.answer ?? '';
  const isSnowballThrown = previousRound.lastSnowball === null && nextRound.lastSnowball !== null;
  const isWon = previousRound.outcome === null && nextRound.outcome?.kind === 'won';

  return [
    ...getLetterSounds({ previous: previousRound, next: nextRound, answer }),
    ...(isWrongWord({ previous: previousRound, next: nextRound }) ? [{ name: 'miss', delayMs: 0 } satisfies SoundCue] : []),
    ...(isSnowballThrown ? [{ name: 'whoosh', delayMs: 0 } satisfies SoundCue] : []),
    // Вместе с конфетти (спека 010, FR-10)
    ...(isWon ? [{ name: 'jingle', delayMs: 0 } satisfies SoundCue] : []),
  ];
};
