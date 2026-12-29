import type { GameState } from '@/game/types';
import { getQuestionKey } from './getQuestionKey';

export const getRemainingQuestionIndexes = ({ questionSet, playedQuestionIndexes }: GameState): number[] => {
  const played = new Set(playedQuestionIndexes);
  const keys = questionSet.questions.map(getQuestionKey);
  const seen = new Set(keys.filter((_, index) => played.has(index)));

  return keys.flatMap((key, index) => {
    if (seen.has(key)) {
      return [];
    }

    seen.add(key);

    return [index];
  });
};
