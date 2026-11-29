import { GAME_CONFIG } from './config';
import { TEST_QUESTIONS } from './questions/testQuestions';
import type { GameState } from './types';

export const createInitialState = (): GameState => ({
  version: 6,
  stage: 'setup',
  teams: [],
  nextTeamNumber: 1,
  questionSet: { source: { kind: 'test' }, questions: TEST_QUESTIONS },
  roundCount: Math.min(GAME_CONFIG.defaultRoundCount, TEST_QUESTIONS.length),
  currentRound: 0,
  round: null,
  playedQuestionIndexes: [],
  startedTeamIds: [],
  spinCount: 0,
  scores: {},
  revealedPlaceCount: 0,
});
