import type { SoundFile } from './types';

// Поправки к общей нормализации пиков. Серии щелчков и звонов звучат тише одиночных эффектов.
export const SOUND_FILES: SoundFile[] = [
  { name: 'click', volume: 0.65 },
  { name: 'bell', volume: 0.7, startOffsetS: 0.061 },
  { name: 'bankrupt', volume: 1 },
  { name: 'miss', volume: 1 },
  { name: 'magic', volume: 1 },
  { name: 'whoosh', volume: 1 },
  { name: 'jingle', volume: 0.75, startOffsetS: 0.15 },
  { name: 'place', volume: 0.85 },
  { name: 'winner', volume: 1 },
];
