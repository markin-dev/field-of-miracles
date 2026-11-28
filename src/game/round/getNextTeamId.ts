import type { Team } from '@/game/types';

type NextTeamParams = {
  teams: Team[];
  currentTeamId: string;
  eliminatedTeamIds: string[];
};

// Следующая по кругу не выбывшая команда, кроме текущей; null — других не осталось
export const getNextTeamId = ({ teams, currentTeamId, eliminatedTeamIds }: NextTeamParams): string | null => {
  const currentIndex = teams.findIndex(({ id }) => id === currentTeamId);

  const candidates = teams
    .map((_, offset) => teams[(currentIndex + 1 + offset) % teams.length])
    .filter(({ id }) => id !== currentTeamId && !eliminatedTeamIds.includes(id));

  return candidates[0]?.id ?? null;
};
