import type { GameState } from '@/game/types';

type FinishChange = {
  previous: GameState;
  next: GameState;
  groupCount: number;
};

export const isWinnerSoundCancelled = ({ previous, next, groupCount }: FinishChange): boolean =>
  previous.stage === 'finished' &&
  previous.revealedPlaceCount >= groupCount &&
  (next.stage !== 'finished' || next.revealedPlaceCount < groupCount);
