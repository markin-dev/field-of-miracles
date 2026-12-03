import type { Sector } from '@/game/types';
import type { SoundName } from '@/platform/audio/types';

// Звук остановки барабана (спека 009, FR-2): на очках треск просто стихает
export const getSectorSound = (sector: Sector): SoundName | null => {
  switch (sector.kind) {
    case 'bankrupt':
      return 'bankrupt';
    case 'zero':
      return 'miss';
    case 'double':
    case 'plus':
    case 'prize':
    case 'snowball':
      return 'magic';
    case 'points':
      return null;
  }
};
