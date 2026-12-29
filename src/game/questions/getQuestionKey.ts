import type { Question } from '@/game/types';

export const getQuestionKey = ({ text }: Question): string => text.trim().replace(/\s+/gu, ' ').toUpperCase();
