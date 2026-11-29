import { applySetupAction } from './applySetupAction';
import { applyRoundAction } from './round/applyRoundAction';
import { startRound } from './round/startRound';
import type { GameAction, GameState, RoundRandom } from './types';

const isRoundOver = ({ round }: GameState): boolean => round !== null && round.outcome !== null;

const startNextRound = (state: GameState, random: RoundRandom): GameState => {
  if (!isRoundOver(state) || state.currentRound >= state.roundCount) {
    return state;
  }

  return startRound({ state: { ...state, currentRound: state.currentRound + 1 }, random });
};

const finishGame = (state: GameState): GameState =>
  isRoundOver(state) && state.currentRound >= state.roundCount ? { ...state, stage: 'finished' } : state;

// Команды, вопросы и число раундов остаются — можно переиграть тем же составом (спека 002, Q6)
const startNewGame = (state: GameState): GameState => ({
  ...state,
  stage: 'setup',
  currentRound: 0,
  round: null,
  playedQuestionIndexes: [],
  startedTeamIds: [],
  scores: {},
});

// Во время игры подготовка заморожена (спека 002, FR-20)
const applyPlayingAction = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'nameLetter':
    case 'passTurn':
    case 'guessWord':
    case 'revealWord':
    case 'spinWheel':
    case 'openCell':
    case 'takePrize':
    case 'declinePrize':
    case 'throwSnowball':
      return applyRoundAction(state, action);
    case 'nextRound':
      return startNextRound(state, action.random);
    case 'finishGame':
      return finishGame(state);
    case 'newGame':
      return startNewGame(state);
    case 'addTeam':
    case 'renameTeam':
    case 'removeTeam':
    case 'setQuestions':
    case 'setRoundCount':
    case 'startGame':
      return state;
  }
};

export const applyAction = (state: GameState, action: GameAction): GameState => {
  switch (state.stage) {
    case 'setup':
      return applySetupAction(state, action);
    case 'playing':
      return applyPlayingAction(state, action);
    case 'finished':
      return action.type === 'newGame' ? startNewGame(state) : state;
  }
};
