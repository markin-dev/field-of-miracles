import { getCellGap, getLineGap, getWordGap } from '@/ui/shared/wordGaps';

type WordLayoutParams = {
  // Клеток в каждом слове
  wordLengths: number[];
  areaWidth: number;
  areaHeight: number;
  maxCellSize: number;
  minCellSize: number;
};

export type WordLayout = {
  cellSize: number;
  // Индексы слов в каждой строке
  lines: number[][];
};

type SplitParams = {
  wordLengths: number[];
  cellSize: number;
  areaWidth: number;
};

const getWordWidth = ({ length, cellSize }: { length: number; cellSize: number }): number =>
  length * cellSize + (length - 1) * getCellGap(cellSize);

const getLineWidth = ({ lengths, cellSize }: { lengths: number[]; cellSize: number }): number =>
  lengths.reduce((width, length) => width + getWordWidth({ length, cellSize }), 0) +
  (lengths.length - 1) * getWordGap(cellSize);

// Жадно, как flex-wrap: слово переходит на новую строку целиком (спека 003, FR-17)
const splitLines = ({ wordLengths, cellSize, areaWidth }: SplitParams): number[][] =>
  wordLengths.reduce<number[][]>((lines, length, index) => {
    const lastLine = lines.at(-1);

    if (lastLine === undefined) {
      return [[index]];
    }

    const lengths = [...lastLine.map((wordIndex) => wordLengths[wordIndex]), length];

    return getLineWidth({ lengths, cellSize }) <= areaWidth
      ? [...lines.slice(0, -1), [...lastLine, index]]
      : [...lines, [index]];
  }, []);

const isFitting = ({ lines, wordLengths, cellSize, areaWidth, areaHeight }: SplitParams & { lines: number[][]; areaHeight: number }): boolean => {
  const height = lines.length * cellSize + (lines.length - 1) * getLineGap(cellSize);

  const isWidthFitting = lines.every(
    (line) => getLineWidth({ lengths: line.map((index) => wordLengths[index]), cellSize }) <= areaWidth,
  );

  return isWidthFitting && height <= areaHeight;
};

// Самая крупная клетка, при которой слово целиком влезает в область; не мельче minCellSize
export const getWordLayout = ({ wordLengths, areaWidth, areaHeight, maxCellSize, minCellSize }: WordLayoutParams): WordLayout => {
  const sizes = Array.from({ length: maxCellSize - minCellSize + 1 }, (_, index) => maxCellSize - index);

  const fittingSize = sizes.find((cellSize) =>
    isFitting({ lines: splitLines({ wordLengths, cellSize, areaWidth }), wordLengths, cellSize, areaWidth, areaHeight }),
  );

  const cellSize = fittingSize ?? minCellSize;

  return { cellSize, lines: splitLines({ wordLengths, cellSize, areaWidth }) };
};
