import type { Spin } from '@/game/types';

// Углы в градусах по часовой стрелке; стрелка сверху. Сектор i занимает [i·w, (i+1)·w) от стрелки
type RotationParams = {
  spin: Spin;
  sectorCount: number;
  // Текущий угол барабана на экране: новый всегда больше — барабан крутится только вперёд
  previousRotation: number;
};

const MIN_TURNS = 4;
const EXTRA_TURNS = 2;

// Стрелка не останавливается на самой границе секторов — иначе не понять, что выпало
const EDGE_MARGIN = 0.15;

const modulo = (value: number, divisor: number): number => ((value % divisor) + divisor) % divisor;

export const getWheelRotation = ({ spin, sectorCount, previousRotation }: RotationParams): number => {
  const sectorAngle = 360 / sectorCount;
  const pointerAngle = (spin.sectorIndex + EDGE_MARGIN + (1 - 2 * EDGE_MARGIN) * spin.offsetRoll) * sectorAngle;
  const turns = MIN_TURNS + Math.min(EXTRA_TURNS, Math.floor(spin.turnsRoll * (EXTRA_TURNS + 1)));
  const turnToTarget = modulo(-pointerAngle - previousRotation, 360);

  return previousRotation + turns * 360 + turnToTarget;
};

export const getSectorAtRotation = ({ rotation, sectorCount }: { rotation: number; sectorCount: number }): number =>
  Math.floor(modulo(-rotation, 360) / (360 / sectorCount)) % sectorCount;
