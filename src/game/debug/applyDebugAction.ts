import { applySetupAction } from '@/game/applySetupAction';
import { createInitialState } from '@/game/createInitialState';
import { ALPHABET } from '@/game/round/alphabet';
import { finishRound } from '@/game/round/finishRound';
import { normalizeLetter } from '@/game/round/normalizeLetter';
import { pickIndex } from '@/game/round/pickIndex';
import type { GameAction, GameState, RoundRandom, RoundState, TeamScore } from '@/game/types';

export type DebugAction = Extract<
  GameAction,
  {
    type:
      | 'debugQuickStart'
      | 'debugSetQuestion'
      | 'debugMakeLastRound'
      | 'debugSetScore'
      | 'debugSetTurn'
      | 'debugOpenAllButOne'
      | 'debugFinishGame';
  }
>;

const isScore = (value: number): boolean => Number.isInteger(value) && value >= 0;

// Новая игра с готовыми командами и тестовыми вопросами — через обычные действия подготовки, с их проверками
const quickStart = ({ teamNames, random }: { teamNames: string[]; random: RoundRandom }): GameState => {
  const withTeams = teamNames.reduce((state, name) => {
    const added = applySetupAction(state, { type: 'addTeam' });
    const team = added.teams.at(-1);

    return team === undefined ? added : applySetupAction(added, { type: 'renameTeam', teamId: team.id, name });
  }, createInitialState());

  return applySetupAction(withTeams, { type: 'startGame', random });
};

// Раунд заново с выбранным вопросом: ход у той же команды, очки раунда у всех 0
const setQuestion = (state: GameState, round: RoundState, questionIndex: number): GameState => {
  if (!Number.isInteger(questionIndex) || state.questionSet.questions[questionIndex] === undefined) {
    return state;
  }

  return {
    ...state,
    round: {
      ...round,
      questionIndex,
      eliminatedTeamIds: [],
      namedLetters: [],
      outcome: null,
      lastSpin: null,
      phase: 'spin',
      prizeTeamIds: [],
      lastSnowball: null,
    },
    playedQuestionIndexes: [...state.playedQuestionIndexes.filter((index) => index !== round.questionIndex), questionIndex],
    scores: Object.fromEntries(Object.entries(state.scores).map(([teamId, score]) => [teamId, { ...score, round: 0 }])),
  };
};

const setScore = ({ state, teamId, score }: { state: GameState; teamId: string; score: TeamScore }): GameState => {
  const isKnownTeam = state.teams.some(({ id }) => id === teamId);

  return isKnownTeam && isScore(score.total) && isScore(score.round)
    ? { ...state, scores: { ...state.scores, [teamId]: score } }
    : state;
};

const setTurn = (state: GameState, round: RoundState, teamId: string): GameState => {
  const isPlaying = state.teams.some(({ id }) => id === teamId) && !round.eliminatedTeamIds.includes(teamId);

  return isPlaying ? { ...state, round: { ...round, currentTeamId: teamId, phase: 'spin' } } : state;
};

// Открыть все закрытые буквы, кроме одной случайной, — без очков; ход и фаза те же (спека 007, FR-12)
const openAllButOne = (state: GameState, round: RoundState, roll: number): GameState => {
  const answer = state.questionSet.questions[round.questionIndex]?.answer ?? '';

  const closedLetters = [...new Set([...answer].map(normalizeLetter))].filter(
    (letter) => ALPHABET.includes(letter) && !round.namedLetters.includes(letter),
  );

  if (closedLetters.length < 2) {
    return state;
  }

  const keptLetter = closedLetters[pickIndex({ roll, length: closedLetters.length })];
  const openedLetters = closedLetters.filter((letter) => letter !== keptLetter);

  return { ...state, round: { ...round, namedLetters: [...round.namedLetters, ...openedLetters] } };
};

// Сразу к итогам: раунд заканчивается без победителя, очки раунда — в общий счёт (спека 007, FR-12a)
const finishGame = (state: GameState, round: RoundState): GameState => {
  const finished = round.outcome === null ? finishRound({ state, outcome: { kind: 'noWinner' } }) : state;

  return { ...finished, stage: 'finished', revealedPlaceCount: 0 };
};

// Отладочные действия над игрой (specs/007-debug-panel/plan.md): быстрый старт — всегда, остальное — во время раунда
export const applyDebugAction = (state: GameState, action: DebugAction): GameState => {
  if (action.type === 'debugQuickStart') {
    return quickStart(action);
  }

  const { round } = state;

  if (state.stage !== 'playing' || round === null) {
    return state;
  }

  switch (action.type) {
    case 'debugSetQuestion':
      return setQuestion(state, round, action.questionIndex);
    case 'debugMakeLastRound':
      return state.roundCount === state.currentRound ? state : { ...state, roundCount: state.currentRound };
    case 'debugSetScore':
      return setScore({ state, teamId: action.teamId, score: action.score });
    case 'debugSetTurn':
      return setTurn(state, round, action.teamId);
    case 'debugOpenAllButOne':
      return round.outcome === null ? openAllButOne(state, round, action.roll) : state;
    case 'debugFinishGame':
      return finishGame(state, round);
  }
};
