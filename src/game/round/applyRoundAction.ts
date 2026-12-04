import { GAME_CONFIG } from '@/game/config';
import type { GameAction, GameState, RoundState, Sector, SpinRandom, TeamScore } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import { ALPHABET } from './alphabet';
import { countLetterCells } from './countLetterCells';
import { finishRound } from './finishRound';
import { getCellLetter } from './getCellLetter';
import { getNextTeamId } from './getNextTeamId';
import { isWordOpened } from './isWordOpened';
import { normalizeLetter } from './normalizeLetter';
import { pickIndex } from './pickIndex';

export type RoundAction = Extract<
  GameAction,
  {
    type: 'nameLetter' | 'passTurn' | 'guessWord' | 'revealWord' | 'spinWheel' | 'openCell' | 'takePrize' | 'declinePrize' | 'throwSnowball';
  }
>;

type RoundStep = {
  state: GameState;
  round: RoundState;
};

const ZERO_SCORE: TeamScore = { total: 0, round: 0 };

// Шаг всегда согласован: state.round — это round
const toStep = (state: GameState, round: RoundState): RoundStep => ({ state: { ...state, round }, round });

const updateRound = ({ state, round }: RoundStep, changes: Partial<RoundState>): GameState =>
  toStep(state, { ...round, ...changes }).state;

const getRoundPoints = ({ state, round }: RoundStep): number => (state.scores[round.currentTeamId] ?? ZERO_SCORE).round;

const setRoundPoints = ({ state, round }: RoundStep, points: number): GameState => {
  const score = state.scores[round.currentTeamId] ?? ZERO_SCORE;

  return { ...state, scores: { ...state.scores, [round.currentTeamId]: { ...score, round: points } } };
};

const getTeamRoundPoints = (state: GameState, teamId: string): number => (state.scores[teamId] ?? ZERO_SCORE).round;

// Снежок бросают в другую команду с очками раунда, в том числе выбывшую (спека 006, FR-7, Q3)
const isSnowballTarget = ({ state, round }: RoundStep, teamId: string): boolean =>
  teamId !== round.currentTeamId &&
  state.teams.some(({ id }) => id === teamId) &&
  getTeamRoundPoints(state, teamId) > 0;

const getAnswer = ({ state, round }: RoundStep): string => state.questionSet.questions[round.questionIndex].answer;

const getSpunSector = ({ round }: RoundStep): Sector | null =>
  round.lastSpin === null ? null : WHEEL_SECTORS[round.lastSpin.sectorIndex] ?? null;

// Новая команда всегда начинает с вращения (спека 005, FR-6)
const passTurn = (step: RoundStep): GameState => {
  const nextTeamId = getNextTeamId({
    teams: step.state.teams,
    currentTeamId: step.round.currentTeamId,
    eliminatedTeamIds: step.round.eliminatedTeamIds,
  });

  return updateRound(step, { currentTeamId: nextTeamId ?? step.round.currentTeamId, phase: 'spin' });
};

const getPhaseAfterSpin = (sector: Sector): RoundState['phase'] => {
  switch (sector.kind) {
    case 'points':
    case 'double':
      return 'letter';
    case 'plus':
      return 'cell';
    case 'prize':
      return 'prize';
    case 'snowball':
      return 'snowball';
    case 'bankrupt':
    case 'zero':
      return 'spin';
  }
};

// Сектор срабатывает сразу; интригу на табло держит экран, показывая состояние до вращения (спека 005, Q1)
const spinWheel = (step: RoundStep, random: SpinRandom): GameState => {
  const id = step.state.spinCount + 1;
  const sectorIndex = pickIndex({ roll: random.sectorRoll, length: WHEEL_SECTORS.length });
  const sector = WHEEL_SECTORS[sectorIndex];

  const { offsetRoll, turnsRoll } = random;

  const spun = toStep(
    { ...step.state, spinCount: id },
    {
      ...step.round,
      lastSpin: { id, sectorIndex, offsetRoll, turnsRoll, teamId: step.round.currentTeamId },
      phase: getPhaseAfterSpin(sector),
      lastSnowball: null,
    },
  );

  switch (sector.kind) {
    case 'bankrupt':
      return passTurn(toStep(setRoundPoints(spun, 0), spun.round));
    case 'zero':
      return passTurn(spun);
    case 'snowball':
      // Бросать не в кого — команда сразу называет букву (спека 006, FR-9)
      return spun.state.teams.some(({ id }) => isSnowballTarget(spun, id)) ? spun.state : updateRound(spun, { phase: 'letter' });
    default:
      return spun.state;
  }
};

// Буква или клетка открыты: если открыто всё слово — раунд выигран ходящей командой
const continueAfterOpening = (step: RoundStep): GameState =>
  isWordOpened({ answer: getAnswer(step), namedLetters: step.round.namedLetters })
    ? finishRound({ state: step.state, outcome: { kind: 'won', teamId: step.round.currentTeamId } })
    : step.state;

const scoreSector = ({ step, sector, cellCount }: { step: RoundStep; sector: Sector | null; cellCount: number }): GameState => {
  const points = getRoundPoints(step);

  switch (sector?.kind) {
    case 'points':
      return setRoundPoints(step, points + sector.value * cellCount);
    case 'plus':
      return setRoundPoints(step, points + GAME_CONFIG.plusLetterValue * cellCount);
    case 'prize':
      return setRoundPoints(step, points + GAME_CONFIG.prizeLetterValue * cellCount);
    case 'snowball':
      return setRoundPoints(step, points + GAME_CONFIG.snowballLetterValue * cellCount);
    case 'double':
      return setRoundPoints(step, points > 0 ? points * 2 : GAME_CONFIG.doubleMinimum);
    default:
      return step.state;
  }
};

const nameLetter = (step: RoundStep, rawLetter: string): GameState => {
  const letter = normalizeLetter(rawLetter);
  const sector = getSpunSector(step);

  const isAccepted =
    step.round.phase === 'letter' && sector !== null && ALPHABET.includes(letter) && !step.round.namedLetters.includes(letter);

  if (!isAccepted) {
    return step.state;
  }

  const named = toStep(step.state, { ...step.round, namedLetters: [...step.round.namedLetters, letter] });
  const cellCount = countLetterCells({ answer: getAnswer(step), letter });

  if (cellCount === 0) {
    return passTurn(named);
  }

  const scored = scoreSector({ step: named, sector, cellCount });

  return continueAfterOpening(toStep(scored, { ...named.round, phase: 'spin' }));
};

const openCell = (step: RoundStep, cellNumber: number): GameState => {
  const answer = getAnswer(step);
  const cellLetter = getCellLetter({ answer, cellNumber });

  if (step.round.phase !== 'cell' || cellLetter === null) {
    return step.state;
  }

  const letter = normalizeLetter(cellLetter);

  if (step.round.namedLetters.includes(letter)) {
    return step.state;
  }

  const cellCount = countLetterCells({ answer, letter });
  const scored = scoreSector({ step, sector: { kind: 'plus' }, cellCount });

  return continueAfterOpening(
    toStep(scored, { ...step.round, namedLetters: [...step.round.namedLetters, letter], phase: 'spin' }),
  );
};

const guessWord = (step: RoundStep, isCorrect: boolean): GameState => {
  const { state, round } = step;

  // Слово — только после вращения, вместо буквы или номера клетки (спека 005, FR-4); на выборе Приза и Снежка — нельзя (спека 006)
  if (round.phase !== 'letter' && round.phase !== 'cell') {
    return state;
  }

  if (isCorrect) {
    const scored = scoreSector({ step, sector: getSpunSector(step), cellCount: 1 });

    return finishRound({ state: scored, outcome: { kind: 'won', teamId: round.currentTeamId } });
  }

  const eliminatedTeamIds = [...round.eliminatedTeamIds, round.currentTeamId];
  const nextTeamId = getNextTeamId({ teams: state.teams, currentTeamId: round.currentTeamId, eliminatedTeamIds });
  const eliminated = toStep(state, { ...round, eliminatedTeamIds });

  // Выбыли все — слово открывается без победителя (спека 003, FR-11)
  return nextTeamId === null
    ? finishRound({ state: eliminated.state, outcome: { kind: 'noWinner' } })
    : updateRound(eliminated, { currentTeamId: nextTeamId, phase: 'spin' });
};

// Приз: команда уходит из раунда со своими очками, ход — следующей (спека 006, FR-3, FR-4)
const takePrize = (step: RoundStep): GameState => {
  const { state, round } = step;
  const eliminatedTeamIds = [...round.eliminatedTeamIds, round.currentTeamId];
  const nextTeamId = getNextTeamId({ teams: state.teams, currentTeamId: round.currentTeamId, eliminatedTeamIds });

  const withPrize = toStep(state, {
    ...round,
    eliminatedTeamIds,
    prizeTeamIds: [...round.prizeTeamIds, round.currentTeamId],
  });

  return nextTeamId === null
    ? finishRound({ state: withPrize.state, outcome: { kind: 'noWinner' } })
    : updateRound(withPrize, { currentTeamId: nextTeamId, phase: 'spin' });
};

// Снежок: до 300 очков раунда соперника переходят бросившей команде; общий счёт не трогается (спека 006, FR-8)
const throwSnowball = (step: RoundStep, targetTeamId: string): GameState => {
  if (!isSnowballTarget(step, targetTeamId)) {
    return step.state;
  }

  const { state, round } = step;
  const targetScore = state.scores[targetTeamId] ?? ZERO_SCORE;
  const amount = Math.min(GAME_CONFIG.snowballAmount, targetScore.round);

  const scores = {
    ...state.scores,
    [targetTeamId]: { ...targetScore, round: targetScore.round - amount },
  };

  const thrown = toStep({ ...state, scores }, round);
  const scored = setRoundPoints(thrown, getRoundPoints(thrown) + amount);

  return toStep(scored, {
    ...round,
    phase: 'spin',
    lastSnowball: { fromTeamId: round.currentTeamId, targetTeamId, amount },
  }).state;
};

export const applyRoundAction = (state: GameState, action: RoundAction): GameState => {
  const { round } = state;

  if (round === null || round.outcome !== null) {
    return state;
  }

  // Без копии: действие, которое ничего не меняет, возвращает то же состояние
  const step: RoundStep = { state, round };

  switch (action.type) {
    case 'spinWheel':
      return round.phase === 'spin' ? spinWheel(step, action.random) : state;
    case 'nameLetter':
      return nameLetter(step, action.letter);
    case 'openCell':
      return openCell(step, action.cellNumber);
    case 'guessWord':
      return guessWord(step, action.isCorrect);
    case 'takePrize':
      return round.phase === 'prize' ? takePrize(step) : state;
    case 'declinePrize':
      return round.phase === 'prize' ? updateRound(step, { phase: 'letter' }) : state;
    case 'throwSnowball':
      return round.phase === 'snowball' ? throwSnowball(step, action.targetTeamId) : state;
    case 'passTurn':
      return passTurn(step);
    case 'revealWord':
      return finishRound({ state, outcome: { kind: 'noWinner' } });
  }
};
