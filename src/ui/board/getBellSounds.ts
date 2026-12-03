import type { SoundCue } from '@/platform/audio/types';

// Звон на середине переворота клетки, с тем же шагом между клетками (спека 010, FR-7).
const BELL_STEP_MS = 150;
const BELL_OFFSET_MS = 300;

export const getBellSounds = (cellCount: number, firstDelayMs = BELL_OFFSET_MS): SoundCue[] =>
  Array.from({ length: cellCount }, (_, step) => ({ name: 'bell', delayMs: step * BELL_STEP_MS + firstDelayMs, step }));
