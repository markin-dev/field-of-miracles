type StageFitParams = {
  viewportWidth: number;
  viewportHeight: number;
  stageWidth: number;
  stageHeight: number;
};

export type StageFit = {
  scale: number;
  offsetX: number;
  offsetY: number;
};

export const getStageFit = ({ viewportWidth, viewportHeight, stageWidth, stageHeight }: StageFitParams): StageFit => {
  const scale = Math.min(viewportWidth / stageWidth, viewportHeight / stageHeight);

  // Целые отступы: сдвиг сцены на полпикселя размывает края букв.
  // max(0, …) — погрешность деления даёт -0 там, где отступа нет
  return {
    scale,
    offsetX: Math.max(0, Math.round((viewportWidth - stageWidth * scale) / 2)),
    offsetY: Math.max(0, Math.round((viewportHeight - stageHeight * scale) / 2)),
  };
};
