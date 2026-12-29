import type { Question } from '@/game/types';
import { getQuestionKey } from './getQuestionKey';

type Params = {
  existing: Question[];
  incoming: Question[];
};

export const getNewQuestions = ({ existing, incoming }: Params): Question[] => {
  const seen = new Set(existing.map(getQuestionKey));

  return incoming.filter((question) => {
    const key = getQuestionKey(question);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
};
