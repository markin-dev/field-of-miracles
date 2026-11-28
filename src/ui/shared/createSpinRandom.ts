import type { SpinRandom } from '@/game/types';

// Случайность генерирует пульт и передаёт в действии — правила игры её не создают (docs/architecture.md)
export const createSpinRandom = (): SpinRandom => ({
  sectorRoll: Math.random(),
  offsetRoll: Math.random(),
  turnsRoll: Math.random(),
});
