import { getRemainingQuestionIndexes } from '@/game/questions/getRemainingQuestionIndexes';
import type { GameState, RoundRandom } from '@/game/types';
import { pickIndex } from './pickIndex';

type StartRoundParams = {
  state: GameState;
  random: RoundRandom;
};

// Вопрос — из ещё не сыгранных в игре; начинающая команда — из ещё не начинавших в текущем круге (спека 003, FR-1, FR-2)
export const startRound = ({ state, random }: StartRoundParams): GameState => {
  const remainingQuestionIndexes = state.isExtended
    ? getRemainingQuestionIndexes(state)
    : state.questionSet.questions.map((_, index) => index).filter((index) => !state.playedQuestionIndexes.includes(index));

  if (remainingQuestionIndexes.length === 0 || state.teams.length === 0) {
    return state;
  }

  const questionIndex = remainingQuestionIndexes[pickIndex({ roll: random.questionRoll, length: remainingQuestionIndexes.length })];
  const notStartedTeams = state.teams.filter(({ id }) => !state.startedTeamIds.includes(id));
  const isCycleOver = notStartedTeams.length === 0;
  const candidates = isCycleOver ? state.teams : notStartedTeams;
  const startingTeam = candidates[pickIndex({ roll: random.teamRoll, length: candidates.length })];

  return {
    ...state,
    round: {
      questionIndex,
      currentTeamId: startingTeam.id,
      eliminatedTeamIds: [],
      namedLetters: [],
      outcome: null,
      lastSpin: null,
      phase: 'spin',
      prizeTeamIds: [],
      lastSnowball: null,
    },
    playedQuestionIndexes: [...state.playedQuestionIndexes, questionIndex],
    startedTeamIds: [...(isCycleOver ? [] : state.startedTeamIds), startingTeam.id],
  };
};
