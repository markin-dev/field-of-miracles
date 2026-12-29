import { GAME_CONFIG } from './config';
import { getStartGameProblems } from './getStartGameProblems';
import { startRound } from './round/startRound';
import type { GameAction, GameState, QuestionSet, RoundRandom } from './types';

type RenameTeamParams = {
  state: GameState;
  teamId: string;
  name: string;
};

const clampRoundCount = ({ roundCount, questionCount }: { roundCount: number; questionCount: number }): number =>
  Math.max(1, Math.min(Math.round(roundCount), questionCount));

const addTeam = (state: GameState): GameState => {
  if (state.teams.length >= GAME_CONFIG.maxTeams) {
    return state;
  }

  return {
    ...state,
    teams: [...state.teams, { id: `team-${state.nextTeamNumber}`, name: '' }],
    nextTeamNumber: state.nextTeamNumber + 1,
  };
};

const renameTeam = ({ state, teamId, name }: RenameTeamParams): GameState => ({
  ...state,
  teams: state.teams.map((team) => (team.id === teamId ? { ...team, name } : team)),
});

const removeTeam = (state: GameState, teamId: string): GameState => ({
  ...state,
  teams: state.teams.filter((team) => team.id !== teamId),
});

const setQuestions = (state: GameState, questionSet: QuestionSet): GameState => ({
  ...state,
  questionSet,
  roundCount: clampRoundCount({ roundCount: state.roundCount, questionCount: questionSet.questions.length }),
});

const setRoundCount = (state: GameState, roundCount: number): GameState => ({
  ...state,
  roundCount: clampRoundCount({ roundCount, questionCount: state.questionSet.questions.length }),
});

const startGame = (state: GameState, random: RoundRandom): GameState => {
  if (getStartGameProblems(state).length > 0) {
    return state;
  }

  return startRound({
    state: {
      ...state,
      stage: 'playing',
      teams: state.teams.map((team) => ({ ...team, name: team.name.trim() })),
      currentRound: 1,
      scores: Object.fromEntries(state.teams.map(({ id }) => [id, { total: 0, round: 0 }])),
    },
    random,
  });
};

export const applySetupAction = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'addTeam':
      return addTeam(state);
    case 'renameTeam':
      return renameTeam({ state, teamId: action.teamId, name: action.name });
    case 'removeTeam':
      return removeTeam(state, action.teamId);
    case 'setQuestions':
      return setQuestions(state, action.questionSet);
    case 'setRoundCount':
      return setRoundCount(state, action.roundCount);
    case 'startGame':
      return startGame(state, action.random);
    case 'nameLetter':
    case 'passTurn':
    case 'guessWord':
    case 'revealWord':
    case 'spinWheel':
    case 'openCell':
    case 'takePrize':
    case 'declinePrize':
    case 'throwSnowball':
    // Быстрый старт админской панели applyAction отдаёт applyDebugAction (спека 007)
    case 'debugQuickStart':
    case 'debugSetQuestion':
    case 'debugMakeLastRound':
    case 'debugSetScore':
    case 'debugSetTurn':
    case 'debugOpenAllButOne':
    case 'debugFinishGame':
    case 'nextRound':
    case 'finishGame':
    case 'revealNextPlace':
    case 'appendQuestions':
    case 'extendGame':
    case 'newGame':
      return state;
  }
};
