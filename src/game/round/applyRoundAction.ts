import type { GameAction, GameState, RoundState, SpinRandom } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import { ALPHABET } from './alphabet';
import { getNextTeamId } from './getNextTeamId';
import { isWordOpened } from './isWordOpened';
import { normalizeLetter } from './normalizeLetter';
import { pickIndex } from './pickIndex';

export type RoundAction = Extract<
  GameAction,
  { type: 'nameLetter' | 'passTurn' | 'guessWord' | 'revealWord' | 'spinWheel' }
>;

type RoundStepParams = {
  state: GameState;
  round: RoundState;
};

const updateRound = ({ state, round }: RoundStepParams, changes: Partial<RoundState>): GameState => ({
  ...state,
  round: { ...round, ...changes },
});

const getNextTeam = ({ state, round }: RoundStepParams, eliminatedTeamIds: string[]): string | null =>
  getNextTeamId({ teams: state.teams, currentTeamId: round.currentTeamId, eliminatedTeamIds });

const passTurn = (step: RoundStepParams): GameState => {
  const nextTeamId = getNextTeam(step, step.round.eliminatedTeamIds);

  return nextTeamId === null ? step.state : updateRound(step, { currentTeamId: nextTeamId });
};

const nameLetter = (step: RoundStepParams, rawLetter: string): GameState => {
  const { state, round } = step;
  const letter = normalizeLetter(rawLetter);

  if (!ALPHABET.includes(letter) || round.namedLetters.includes(letter)) {
    return state;
  }

  const namedLetters = [...round.namedLetters, letter];
  const { answer } = state.questionSet.questions[round.questionIndex];
  const isInAnswer = [...answer].some((answerLetter) => normalizeLetter(answerLetter) === letter);

  if (!isInAnswer) {
    return updateRound(step, {
      namedLetters,
      currentTeamId: getNextTeam(step, round.eliminatedTeamIds) ?? round.currentTeamId,
    });
  }

  return updateRound(step, {
    namedLetters,
    outcome: isWordOpened({ answer, namedLetters }) ? { kind: 'won', teamId: round.currentTeamId } : null,
  });
};

const guessWord = (step: RoundStepParams, isCorrect: boolean): GameState => {
  const { round } = step;

  if (isCorrect) {
    return updateRound(step, { outcome: { kind: 'won', teamId: round.currentTeamId } });
  }

  const eliminatedTeamIds = [...round.eliminatedTeamIds, round.currentTeamId];
  const nextTeamId = getNextTeam(step, eliminatedTeamIds);

  // Выбыли все — слово открывается без победителя (спека 003, FR-11)
  return nextTeamId === null
    ? updateRound(step, { eliminatedTeamIds, outcome: { kind: 'noWinner' } })
    : updateRound(step, { eliminatedTeamIds, currentTeamId: nextTeamId });
};

// Действие сектора — шаг 005; здесь только результат вращения, одинаковый для пульта и табло
const spinWheel = ({ state, round }: RoundStepParams, random: SpinRandom): GameState => {
  const id = state.spinCount + 1;

  return {
    ...state,
    spinCount: id,
    round: {
      ...round,
      lastSpin: {
        id,
        sectorIndex: pickIndex({ roll: random.sectorRoll, length: WHEEL_SECTORS.length }),
        offsetRoll: random.offsetRoll,
        turnsRoll: random.turnsRoll,
      },
    },
  };
};

export const applyRoundAction = (state: GameState, action: RoundAction): GameState => {
  const { round } = state;

  if (round === null || round.outcome !== null) {
    return state;
  }

  const step = { state, round };

  switch (action.type) {
    case 'nameLetter':
      return nameLetter(step, action.letter);
    case 'passTurn':
      return passTurn(step);
    case 'guessWord':
      return guessWord(step, action.isCorrect);
    case 'revealWord':
      return updateRound(step, { outcome: { kind: 'noWinner' } });
    case 'spinWheel':
      return spinWheel(step, action.random);
  }
};
