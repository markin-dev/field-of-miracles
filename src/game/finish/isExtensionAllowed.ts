import type { GameState } from '@/game/types';
import { getPlaceGroups } from './getPlaceGroups';
import { getStandings } from './getStandings';

export const isExtensionAllowed = (state: GameState): boolean =>
  state.stage === 'finished' && state.revealedPlaceCount < getPlaceGroups(getStandings(state)).length;
