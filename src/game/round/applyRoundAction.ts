import type { GameAction, GameState, RoundState } from '@/game/types';
import { ALPHABET } from './alphabet';
import { getNextTeamId } from './getNextTeamId';
import { isWordOpened } from './isWordOpened';
import { normalizeLetter } from './normalizeLetter';

export type RoundAction = Extract<GameAction, { type: 'nameLetter' | 'passTurn' | 'guessWord' | 'revealWord' }>;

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
  }
};
