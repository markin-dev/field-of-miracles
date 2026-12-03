import type { GameState } from '@/game/types';
import type { SoundName } from '@/platform/audio/types';

type FinishChange = {
  previous: GameState;
  next: GameState;
  // Сколько всего мест (групп поделивших место) на итогах
  groupCount: number;
};

// Итоги (спека 009, FR-2): открытое место — аплодисменты, первое место — бурная овация.
// Переход в итоги ничего не открывает, отмена закрывает место — тишина
export const getFinishSound = ({ previous, next, groupCount }: FinishChange): SoundName | null => {
  if (previous.stage !== 'finished' || next.stage !== 'finished' || next.revealedPlaceCount <= previous.revealedPlaceCount) {
    return null;
  }

  return next.revealedPlaceCount >= groupCount ? 'winner' : 'place';
};
