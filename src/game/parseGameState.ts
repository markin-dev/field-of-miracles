import { GAME_CONFIG } from './config';
import { WHEEL_SECTORS } from './wheel';
import type {
  GameStage,
  GameState,
  Question,
  QuestionSet,
  QuestionSource,
  RoundOutcome,
  RoundState,
  Snowball,
  Spin,
  Team,
  TeamScore,
  TurnPhase,
} from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

const isTeam = (value: unknown): value is Team =>
  isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string';

const isQuestion = (value: unknown): value is Question =>
  isRecord(value) && typeof value.text === 'string' && typeof value.answer === 'string';

const isQuestionSource = (value: unknown): value is QuestionSource =>
  isRecord(value) &&
  (value.kind === 'test' || value.kind === 'combined' || (value.kind === 'file' && typeof value.fileName === 'string'));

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

const isRoll = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1;

const isSpin = (value: unknown): value is Spin | null =>
  value === null ||
  (isRecord(value) &&
    isCount(value.id) &&
    isCount(value.sectorIndex) &&
    value.sectorIndex < WHEEL_SECTORS.length &&
    isRoll(value.offsetRoll) &&
    isRoll(value.turnsRoll) &&
    typeof value.teamId === 'string');

const PHASES: string[] = ['spin', 'letter', 'cell', 'prize', 'snowball'];

const isPhase = (value: unknown): value is TurnPhase => typeof value === 'string' && PHASES.includes(value);

const isSnowball = (value: unknown): value is Snowball | null =>
  value === null ||
  (isRecord(value) &&
    typeof value.fromTeamId === 'string' &&
    typeof value.targetTeamId === 'string' &&
    isCount(value.amount));

// Очки раунда могут стать любыми целыми (×2), но не отрицательными
const isTeamScore = (value: unknown): value is TeamScore =>
  isRecord(value) && isCount(value.total) && isCount(value.round);

const isScores = (value: unknown): value is Record<string, TeamScore> =>
  isRecord(value) && Object.values(value).every(isTeamScore);

const isRound = (value: unknown): value is RoundState | null => {
  if (value === null) {
    return true;
  }

  if (!isRecord(value)) {
    return false;
  }

  const { questionIndex, currentTeamId, eliminatedTeamIds, namedLetters, outcome, lastSpin, phase, prizeTeamIds, lastSnowball } =
    value;

  return (
    isCount(questionIndex) &&
    typeof currentTeamId === 'string' &&
    isStringList(eliminatedTeamIds) &&
    isStringList(namedLetters) &&
    isOutcome(outcome) &&
    isSpin(lastSpin) &&
    isPhase(phase) &&
    isStringList(prizeTeamIds) &&
    isSnowball(lastSnowball)
  );
};

const isTeamList = (value: unknown): value is Team[] =>
  Array.isArray(value) && value.length <= GAME_CONFIG.maxTeams && value.every(isTeam);

// Сохранение могло испортиться или остаться от старой версии — тогда игра начинается с чистой подготовки
export const parseGameState = (value: unknown): GameState | null => {
  if (!isRecord(value) || value.version !== 6) {
    return null;
  }

  const {
    stage,
    teams,
    nextTeamNumber,
    questionSet,
    roundCount,
    currentRound,
    isExtended,
    round,
    playedQuestionIndexes,
    startedTeamIds,
    spinCount,
    scores,
    revealedPlaceCount,
  } = value;

  const isValid =
    isStage(stage) &&
    isTeamList(teams) &&
    isCount(nextTeamNumber) &&
    isQuestionSet(questionSet) &&
    isCount(roundCount) &&
    roundCount <= questionSet.questions.length &&
    isCount(currentRound) &&
    (isExtended === undefined || typeof isExtended === 'boolean') &&
    isRound(round) &&
    (round === null || round.questionIndex < questionSet.questions.length) &&
    isCountList(playedQuestionIndexes) &&
    isStringList(startedTeamIds) &&
    isCount(spinCount) &&
    isScores(scores) &&
    isCount(revealedPlaceCount);

  if (!isValid) {
    return null;
  }

  return {
    version: 6,
    stage,
    teams,
    nextTeamNumber,
    questionSet,
    roundCount,
    currentRound,
    isExtended,
    round,
    playedQuestionIndexes,
    startedTeamIds,
    spinCount,
    scores,
    revealedPlaceCount,
  };
};
