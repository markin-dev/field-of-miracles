import type { GameState, Team } from '@/game/types';

// Очки выбывших команд остаются в раунде до его завершения.
export const getSnowballTargets = ({ teams, scores, round }: GameState): Team[] =>
  round === null || round.outcome !== null || round.phase !== 'snowball'
    ? []
    : teams.filter(({ id }) => id !== round.currentTeamId && (scores[id]?.round ?? 0) > 0);
