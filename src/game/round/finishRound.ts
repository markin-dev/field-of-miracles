import { GAME_CONFIG } from '@/game/config';
import type { GameState, RoundOutcome } from '@/game/types';

type FinishRoundParams = {
  state: GameState;
  outcome: RoundOutcome;
};

// Единственное место итога раунда: бонус открывшей слово, затем очки раунда у всех — в общий счёт (спека 005, FR-2)
export const finishRound = ({ state, outcome }: FinishRoundParams): GameState => {
  if (state.round === null) {
    return state;
  }

  const scores = Object.fromEntries(
    Object.entries(state.scores).map(([teamId, { total, round }]) => {
      const bonus = outcome.kind === 'won' && outcome.teamId === teamId ? GAME_CONFIG.wordBonus : 0;

      return [teamId, { total: total + round + bonus, round: 0 }];
    }),
  );

  return { ...state, scores, round: { ...state.round, outcome, phase: 'spin' } };
};
