import { GAME_CONFIG } from './config';
import type { Team } from './types';

type TeamNameParams = {
  name: string;
  teamId: string;
  teams: Team[];
};

const toComparable = (name: string): string => name.trim().toLowerCase();

export const getTeamNameError = ({ name, teamId, teams }: TeamNameParams): string | null => {
  const trimmedName = name.trim();

  if (trimmedName === '') {
    return 'Введите название';
  }

  if (trimmedName.length > GAME_CONFIG.maxTeamNameLength) {
    return `Не больше ${GAME_CONFIG.maxTeamNameLength} символов`;
  }

  const isDuplicate = teams.some((team) => team.id !== teamId && toComparable(team.name) === toComparable(name));

  return isDuplicate ? 'Такое название уже есть' : null;
};
