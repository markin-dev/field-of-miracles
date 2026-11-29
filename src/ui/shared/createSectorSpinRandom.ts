import type { SpinRandom } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';

// Админская панель: обычное вращение, которое остановится на нужном секторе (спека 007, FR-5).
// sectorRoll — середина сектора, остальное случайно, как у ведущего
export const createSectorSpinRandom = (sectorIndex: number): SpinRandom => ({
  sectorRoll: (sectorIndex + 0.5) / WHEEL_SECTORS.length,
  offsetRoll: Math.random(),
  turnsRoll: Math.random(),
});
