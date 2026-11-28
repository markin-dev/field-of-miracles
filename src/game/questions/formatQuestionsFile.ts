import type { Question } from '@/game/types';

export const formatQuestionsFile = (questions: Question[]): string =>
  `${questions.map(({ text, answer }) => `${text}\n${answer}`).join('\n\n')}\n`;
