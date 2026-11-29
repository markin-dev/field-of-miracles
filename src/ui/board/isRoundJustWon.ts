import type { GameState } from '@/game/types';

type RoundChange = {
  previous: GameState;
  next: GameState;
};

// Слово только что отгадано — повод для конфетти (спека 010, FR-10).
// Тот же раунд и итог появился именно сейчас: отмена, перезагрузка табло и раунд без победителя конфетти не дают
export const isRoundJustWon = ({ previous, next }: RoundChange): boolean =>
  previous.round !== null &&
  next.round !== null &&
  previous.currentRound === next.currentRound &&
  previous.round.questionIndex === next.round.questionIndex &&
  previous.round.outcome === null &&
  next.round.outcome?.kind === 'won';
