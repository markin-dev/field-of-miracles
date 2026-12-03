// Контрольные точки CSS cubic-bezier(x1, y1, x2, y2); концы — (0, 0) и (1, 1)
export type BezierCurve = [number, number, number, number];

const ITERATIONS = 40;

const getCoordinate = ({ first, second, parameter }: { first: number; second: number; parameter: number }): number => {
  const rest = 1 - parameter;

  return 3 * rest * rest * parameter * first + 3 * rest * parameter * parameter * second + parameter ** 3;
};

// Доля пройденного пути (0…1) → доля времени (0…1): когда анимация с этой кривой проходит заданную долю.
// Кривая по пути монотонна (y1, y2 в 0…1), поэтому параметр находится делением пополам
export const getBezierTime = ({ curve, progress }: { curve: BezierCurve; progress: number }): number => {
  const [x1, y1, x2, y2] = curve;

  const { low, high } = Array.from({ length: ITERATIONS }).reduce<{ low: number; high: number }>(
    (range) => {
      const middle = (range.low + range.high) / 2;
      const isBelow = getCoordinate({ first: y1, second: y2, parameter: middle }) < progress;

      return isBelow ? { low: middle, high: range.high } : { low: range.low, high: middle };
    },
    { low: 0, high: 1 },
  );

  return getCoordinate({ first: x1, second: x2, parameter: (low + high) / 2 });
};
