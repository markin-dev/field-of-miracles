import { getBezierTime } from '@/ui/shared/getBezierTime';
import { SPIN_EASING } from '@/ui/shared/wheelTiming';

type CrackleParams = {
  fromRotation: number;
  toRotation: number;
  sectorCount: number;
  durationMs: number;
};

// В разгоне границы мелькают чаще — щелчки ближе этого сливаются в один, иначе вместо треска гул
export const MIN_CLICK_GAP_MS = 30;

// Моменты щелчков треска, мс от начала вращения (спека 009, FR-2).
// Граница сектора проходит под стрелкой, когда угол барабана кратен ширине сектора;
// время берётся по той же кривой, что у диска, — щелчки замедляются вместе с ним и стихают с остановкой
export const getCrackleTimes = ({ fromRotation, toRotation, sectorCount, durationMs }: CrackleParams): number[] => {
  const sectorAngle = 360 / sectorCount;
  const firstBoundary = Math.floor(fromRotation / sectorAngle) + 1;
  const lastBoundary = Math.floor(toRotation / sectorAngle);
  const distance = toRotation - fromRotation;

  if (distance <= 0 || lastBoundary < firstBoundary) {
    return [];
  }

  const times = Array.from({ length: lastBoundary - firstBoundary + 1 }, (_, index) => {
    const progress = ((firstBoundary + index) * sectorAngle - fromRotation) / distance;

    return getBezierTime({ curve: SPIN_EASING, progress }) * durationMs;
  });

  return times.reduce<number[]>((kept, time) => {
    const previous = kept.at(-1);

    return previous === undefined || time - previous >= MIN_CLICK_GAP_MS ? [...kept, time] : kept;
  }, []);
};
