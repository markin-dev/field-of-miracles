import { GAME_CONFIG } from './config';
import { getStartGameProblems } from './getStartGameProblems';
import type { GameAction, GameState, QuestionSet } from './types';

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

const startGame = (state: GameState): GameState => {
  if (getStartGameProblems(state).length > 0) {
    return state;
  }

  return {
    ...state,
    stage: 'playing',
    teams: state.teams.map((team) => ({ ...team, name: team.name.trim() })),
    currentRound: 1,
  };
};

// Команды, вопросы и число раундов остаются — можно переиграть тем же составом (спека 002, Q6)
const startNewGame = (state: GameState): GameState => ({
  ...state,
  stage: 'setup',
  currentRound: 0,
});

const applySetupAction = (state: GameState, action: GameAction): GameState => {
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
      return startGame(state);
    case 'newGame':
      return state;
  }
};

export const applyAction = (state: GameState, action: GameAction): GameState => {
  // После старта подготовка заморожена: меняется только «Новая игра» (спека 002, FR-20)
  if (state.stage === 'playing') {
    return action.type === 'newGame' ? startNewGame(state) : state;
  }

  return applySetupAction(state, action);
};
