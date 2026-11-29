type PickFontSizeParams = {
  maxSize: number;
  minSize: number;
  step: number;
  // Помещается ли текст при этом размере — меряет браузер
  isFitting: (size: number) => boolean;
};

// Самый крупный размер, при котором текст помещается; не помещается и при наименьшем — наименьший (спека 005, FR-16a)
export const pickFontSize = ({ maxSize, minSize, step, isFitting }: PickFontSizeParams): number => {
  const sizes = Array.from({ length: Math.floor((maxSize - minSize) / step) + 1 }, (_, index) => maxSize - index * step);

  return sizes.find(isFitting) ?? minSize;
};
