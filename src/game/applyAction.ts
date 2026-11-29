import { applySetupAction } from './applySetupAction';
import { applyDebugAction } from './debug/applyDebugAction';
import { getPlaceGroups } from './finish/getPlaceGroups';
import { getStandings } from './finish/getStandings';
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

// Итоги начинаются с пустых мест — их открывает ведущий (спека 008, FR-4)
const finishGame = (state: GameState): GameState =>
  isRoundOver(state) && state.currentRound >= state.roundCount ? { ...state, stage: 'finished', revealedPlaceCount: 0 } : state;

// Следующее место снизу; поделившие место открываются вместе (спека 008, FR-4)
const revealNextPlace = (state: GameState): GameState => {
  const groupCount = getPlaceGroups(getStandings({ teams: state.teams, scores: state.scores })).length;

  return state.revealedPlaceCount < groupCount ? { ...state, revealedPlaceCount: state.revealedPlaceCount + 1 } : state;
};

// Команды, вопросы и число раундов остаются — можно переиграть тем же составом (спека 002, Q6)
const startNewGame = (state: GameState): GameState => ({
  ...state,
  stage: 'setup',
  currentRound: 0,
  round: null,
  playedQuestionIndexes: [],
  startedTeamIds: [],
  scores: {},
  revealedPlaceCount: 0,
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
    case 'debugQuickStart':
    case 'debugSetQuestion':
    case 'debugMakeLastRound':
    case 'debugSetScore':
    case 'debugSetTurn':
    case 'debugOpenAllButOne':
    case 'debugFinishGame':
      return applyDebugAction(state, action);
    case 'nextRound':
      return startNextRound(state, action.random);
    case 'finishGame':
      return finishGame(state);
    case 'revealNextPlace':
      return state;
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
      return action.type === 'debugQuickStart' ? applyDebugAction(state, action) : applySetupAction(state, action);
    case 'playing':
      return applyPlayingAction(state, action);
    case 'finished':
      // Быстрый старт админской панели работает и после конца игры (спека 007, FR-7)
      if (action.type === 'debugQuickStart') {
        return applyDebugAction(state, action);
      }

      switch (action.type) {
        case 'newGame':
          return startNewGame(state);
        case 'revealNextPlace':
          return revealNextPlace(state);
        default:
          return state;
      }
  }
};
