import type { Team, TeamScore } from '@/game/types';

export type Standing = {
  teamId: string;
  place: number;
  total: number;
};

type StandingsParams = {
  teams: Team[];
  scores: Record<string, TeamScore>;
};

// Места по общему счёту: равные делят место, следующее пропускается — 1, 1, 3 (спека 008, FR-1, Q2).
// Внутри места — порядок команд в игре (сортировка устойчивая)
export const getStandings = ({ teams, scores }: StandingsParams): Standing[] => {
  const sorted = teams
    .map(({ id }) => ({ teamId: id, total: scores[id]?.total ?? 0 }))
    .sort((a, b) => b.total - a.total);

  return sorted.map((entry) => ({ ...entry, place: sorted.findIndex(({ total }) => total === entry.total) + 1 }));
};
