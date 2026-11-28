import { GAME_CONFIG } from './config';
import { getTeamNameError } from './getTeamNameError';
import type { GameState } from './types';

export const getStartGameProblems = ({ teams, questionSet }: GameState): string[] => {
  const hasNameErrors = teams.some(({ id, name }) => getTeamNameError({ name, teamId: id, teams }) !== null);

  return [
    ...(teams.length < GAME_CONFIG.minTeams ? [`Нужно хотя бы ${GAME_CONFIG.minTeams} команды`] : []),
    ...(hasNameErrors ? ['Исправьте названия команд'] : []),
    ...(questionSet.questions.length === 0 ? ['Нет вопросов'] : []),
  ];
};
