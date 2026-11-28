import { GAME_CONFIG } from './config';
import type { GameStage, GameState, Question, QuestionSet, QuestionSource, Team } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

const isTeam = (value: unknown): value is Team =>
  isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string';

const isQuestion = (value: unknown): value is Question =>
  isRecord(value) && typeof value.text === 'string' && typeof value.answer === 'string';

const isQuestionSource = (value: unknown): value is QuestionSource =>
  isRecord(value) && (value.kind === 'test' || (value.kind === 'file' && typeof value.fileName === 'string'));

const isQuestionSet = (value: unknown): value is QuestionSet => {
  if (!isRecord(value)) {
    return false;
  }

  const { source, questions } = value;

  return isQuestionSource(source) && Array.isArray(questions) && questions.every(isQuestion);
};

const isStage = (value: unknown): value is GameStage => value === 'setup' || value === 'playing';

const isTeamList = (value: unknown): value is Team[] =>
  Array.isArray(value) && value.length <= GAME_CONFIG.maxTeams && value.every(isTeam);

// Сохранение могло испортиться или остаться от старой версии — тогда игра начинается с чистой подготовки
export const parseGameState = (value: unknown): GameState | null => {
  if (!isRecord(value) || value.version !== 1) {
    return null;
  }

  const { stage, teams, nextTeamNumber, questionSet, roundCount, currentRound } = value;

  const isValid =
    isStage(stage) &&
    isTeamList(teams) &&
    isCount(nextTeamNumber) &&
    isQuestionSet(questionSet) &&
    isCount(roundCount) &&
    roundCount <= questionSet.questions.length &&
    isCount(currentRound);

  if (!isValid) {
    return null;
  }

  return { version: 1, stage, teams, nextTeamNumber, questionSet, roundCount, currentRound };
};
