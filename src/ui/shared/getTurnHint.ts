import { GAME_CONFIG } from '@/game/config';
import type { GameState } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';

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
    switch (sector?.kind) {
      case 'points':
        return `«${teamName}»: назовите букву или слово — ${sector.value} за каждую букву`;
      // После отказа от приза (спека 006, FR-10)
      case 'prize':
        return `«${teamName}»: назовите букву или слово — ${GAME_CONFIG.prizeLetterValue} за каждую букву`;
      // Снежок, а бросать не в кого (спека 006, FR-9, ревизия 4)
      case 'snowball':
        return `Снежок: бросать не в кого. «${teamName}»: назовите букву или слово — ${GAME_CONFIG.snowballLetterValue} за каждую букву`;
      default:
        return `«${teamName}»: назовите букву или слово — очки раунда ×2, при нуле — ${GAME_CONFIG.doubleMinimum}`;
    }
  }

  if (round.phase === 'cell') {
    return `«${teamName}»: назовите номер клетки или слово. За каждую открытую клетку — ${GAME_CONFIG.plusLetterValue} очков`;
  }

  if (round.phase === 'prize') {
    return `«${teamName}»: Приз! Забрать приз и выйти из раунда или играть букву за ${GAME_CONFIG.prizeLetterValue}`;
  }

  if (round.phase === 'snowball') {
    return `«${teamName}»: Снежок! В кого бросаем?`;
  }

  const isOtherTeamSpin = spin !== null && spin.teamId !== round.currentTeamId;

  if (sector?.kind === 'bankrupt' && isOtherTeamSpin) {
    return `Банкрот у «${getTeamName(spin.teamId)}»: очки раунда сгорели. Крутит «${teamName}»`;
  }

  if (sector?.kind === 'zero' && isOtherTeamSpin) {
    return `Ноль у «${getTeamName(spin.teamId)}». Крутит «${teamName}»`;
  }

  if (sector?.kind === 'prize' && isOtherTeamSpin && round.prizeTeamIds.includes(spin.teamId)) {
    return `«${getTeamName(spin.teamId)}» забрали приз. Крутит «${teamName}»`;
  }

  const snowball = round.lastSnowball;

  if (sector?.kind === 'snowball' && !isOtherTeamSpin && snowball !== null) {
    return `Снежок: «${teamName}» забрали ${snowball.amount} у «${getTeamName(snowball.targetTeamId)}». Крутите барабан`;
  }

  return `«${teamName}»: крутите барабан`;
};
