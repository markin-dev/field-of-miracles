import { GAME_CONFIG } from './config';
import type { GameState } from './types';

type UpdateHistoryParams = {
  history: GameState[];
  previous: GameState;
  next: GameState;
};

// Стопка отмен ведётся только во время игры: старт и новая игра её очищают (спека 005, FR-21)
export const updateHistory = ({ history, previous, next }: UpdateHistoryParams): GameState[] => {
  if (next === previous) {
    return history;
  }

  if (previous.stage === 'setup' || next.stage === 'setup') {
    return [];
  }

  return [...history, previous].slice(-GAME_CONFIG.historyLimit);
};
