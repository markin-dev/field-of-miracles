import type { GameState } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import { getSectorLabel } from './sectorView';

// Подсказка ведущему: чего ждём от ходящей команды (спека 005, FR-14)
export const getTurnHint = (state: GameState): string => {
  const { round } = state;

  if (round === null || round.outcome !== null) {
    return '';
  }

  const getTeamName = (teamId: string): string => state.teams.find(({ id }) => id === teamId)?.name ?? '';
  const teamName = getTeamName(round.currentTeamId);
  const spin = round.lastSpin;
  const sector = spin === null ? undefined : WHEEL_SECTORS[spin.sectorIndex];

  if (round.phase === 'letter') {
    return sector?.kind === 'points'
      ? `«${teamName}»: назовите букву или слово — ${sector.value} за каждую букву`
      : `«${teamName}»: назовите букву или слово — очки раунда ×2`;
  }

  if (round.phase === 'cell') {
    return `«${teamName}»: назовите номер клетки или слово`;
  }

  const isOtherTeamSpin = spin !== null && spin.teamId !== round.currentTeamId;

  if (sector?.kind === 'bankrupt' && isOtherTeamSpin) {
    return `Банкрот у «${getTeamName(spin.teamId)}»: очки раунда сгорели. Крутит «${teamName}»`;
  }

  if (sector?.kind === 'zero' && isOtherTeamSpin) {
    return `Ноль у «${getTeamName(spin.teamId)}». Крутит «${teamName}»`;
  }

  // Приз, Поздравление, Снежок — до шагов 006–007 просто крутят снова (спека 005, Q5)
  if (sector !== undefined && ['prize', 'greeting', 'snowball'].includes(sector.kind) && !isOtherTeamSpin) {
    return `Сектор «${getSectorLabel(sector)}»: «${teamName}» крутит снова`;
  }

  return `«${teamName}»: крутите барабан`;
};
