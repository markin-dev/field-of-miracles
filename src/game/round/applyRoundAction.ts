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
  { type: 'nameLetter' | 'passTurn' | 'guessWord' | 'revealWord' | 'spinWheel' | 'openCell' }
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
    case 'bankrupt':
    case 'zero':
    case 'prize':
    case 'greeting':
    case 'snowball':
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
    },
  );

  switch (sector.kind) {
    case 'bankrupt':
      return passTurn(toStep(setRoundPoints(spun, 0), spun.round));
    case 'zero':
      return passTurn(spun);
    default:
      return spun.state;
  }
};

// Буква или клетка открыты: если открыто всё слово — раунд выигран ходящей командой
const continueAfterOpening = (step: RoundStep): GameState =>
  isWordOpened({ answer: getAnswer(step), namedLetters: step.round.namedLetters })
    ? finishRound({ state: step.state, outcome: { kind: 'won', teamId: step.round.currentTeamId } })
    : step.state;

const getPointsForLetter = ({ step, sector, cellCount }: { step: RoundStep; sector: Sector; cellCount: number }): number => {
  const points = getRoundPoints(step);

  if (sector.kind === 'points') {
    return points + sector.value * cellCount;
  }

  // ×2: удваиваем сколько есть, при нуле — минимум (docs/product.md, Q4)
  return points > 0 ? points * 2 : GAME_CONFIG.doubleMinimum;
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

  const scored = setRoundPoints(named, getPointsForLetter({ step, sector, cellCount }));

  return continueAfterOpening(toStep(scored, { ...named.round, phase: 'spin' }));
};

const openCell = (step: RoundStep, cellNumber: number): GameState => {
  const cellLetter = getCellLetter({ answer: getAnswer(step), cellNumber });

  if (step.round.phase !== 'cell' || cellLetter === null) {
    return step.state;
  }

  const letter = normalizeLetter(cellLetter);

  if (step.round.namedLetters.includes(letter)) {
    return step.state;
  }

  // Буква клетки становится названной — открываются все такие клетки (specs/005-turns-scoring/plan.md)
  return continueAfterOpening(
    toStep(step.state, { ...step.round, namedLetters: [...step.round.namedLetters, letter], phase: 'spin' }),
  );
};

const guessWord = (step: RoundStep, isCorrect: boolean): GameState => {
  const { state, round } = step;

  // Слово — только после вращения, вместо буквы или номера клетки (спека 005, FR-4)
  if (round.phase === 'spin') {
    return state;
  }

  if (isCorrect) {
    return finishRound({ state, outcome: { kind: 'won', teamId: round.currentTeamId } });
  }

  const eliminatedTeamIds = [...round.eliminatedTeamIds, round.currentTeamId];
  const nextTeamId = getNextTeamId({ teams: state.teams, currentTeamId: round.currentTeamId, eliminatedTeamIds });
  const eliminated = toStep(state, { ...round, eliminatedTeamIds });

  // Выбыли все — слово открывается без победителя (спека 003, FR-11)
  return nextTeamId === null
    ? finishRound({ state: eliminated.state, outcome: { kind: 'noWinner' } })
    : updateRound(eliminated, { currentTeamId: nextTeamId, phase: 'spin' });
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
    case 'passTurn':
      return passTurn(step);
    case 'revealWord':
      return finishRound({ state, outcome: { kind: 'noWinner' } });
  }
};
