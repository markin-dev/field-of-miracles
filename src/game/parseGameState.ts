import { GAME_CONFIG } from './config';
import type { GameStage, GameState, Question, QuestionSet, QuestionSource, RoundOutcome, RoundState, Team } from './types';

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

const isStage = (value: unknown): value is GameStage => value === 'setup' || value === 'playing' || value === 'finished';

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isCountList = (value: unknown): value is number[] => Array.isArray(value) && value.every(isCount);

const isOutcome = (value: unknown): value is RoundOutcome | null =>
  value === null ||
  (isRecord(value) && (value.kind === 'noWinner' || (value.kind === 'won' && typeof value.teamId === 'string')));

const isRound = (value: unknown): value is RoundState | null => {
  if (value === null) {
    return true;
  }

  if (!isRecord(value)) {
    return false;
  }

  const { questionIndex, currentTeamId, eliminatedTeamIds, namedLetters, outcome } = value;

  return (
    isCount(questionIndex) &&
    typeof currentTeamId === 'string' &&
    isStringList(eliminatedTeamIds) &&
    isStringList(namedLetters) &&
    isOutcome(outcome)
  );
};

const isTeamList = (value: unknown): value is Team[] =>
  Array.isArray(value) && value.length <= GAME_CONFIG.maxTeams && value.every(isTeam);

// Сохранение могло испортиться или остаться от старой версии — тогда игра начинается с чистой подготовки
export const parseGameState = (value: unknown): GameState | null => {
  if (!isRecord(value) || value.version !== 2) {
    return null;
  }

  const { stage, teams, nextTeamNumber, questionSet, roundCount, currentRound, round, playedQuestionIndexes, startedTeamIds } =
    value;

  const isValid =
    isStage(stage) &&
    isTeamList(teams) &&
    isCount(nextTeamNumber) &&
    isQuestionSet(questionSet) &&
    isCount(roundCount) &&
    roundCount <= questionSet.questions.length &&
    isCount(currentRound) &&
    isRound(round) &&
    (round === null || round.questionIndex < questionSet.questions.length) &&
    isCountList(playedQuestionIndexes) &&
    isStringList(startedTeamIds);

  if (!isValid) {
    return null;
  }

  return {
    version: 2,
    stage,
    teams,
    nextTeamNumber,
    questionSet,
    roundCount,
    currentRound,
    round,
    playedQuestionIndexes,
    startedTeamIds,
  };
};
