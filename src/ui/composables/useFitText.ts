import { watch } from 'vue';
import { pickFontSize } from '@/ui/shared/pickFontSize';

type UseFitTextParams = {
  getElement: () => HTMLElement | null;
  getText: () => string;
  maxSize: number;
  minSize: number;
  maxLines: number;
  lineHeight: number;
};

type UseFitText = {
  init: () => void;
  destroy: () => void;
};

const SIZE_STEP = 2;

// Размер шрифта под ширину блока: слово не шире блока, строк не больше maxLines (спека 005, FR-16a).
// Меряет сам браузер; размер ставится прямо в style — его меняет только этот композабл
export const useFitText = ({ getElement, getText, maxSize, minSize, maxLines, lineHeight }: UseFitTextParams): UseFitText => {
  const tracker: { observer: ResizeObserver | null; stopWatch: (() => void) | null; width: number; frame: number | null } = {
    observer: null,
    stopWatch: null,
    width: -1,
    frame: null,
  };

  const fit = (): void => {
    const element = getElement();

    if (element === null) {
      return;
    }

    const isFitting = (size: number): boolean => {
      element.style.fontSize = `${size}px`;

      // Запас в полстроки: шрифт кириллицы чуть раздувает строку сверх line-height, а лишняя строка — это целая строка
      return element.scrollWidth <= element.clientWidth && element.scrollHeight <= size * lineHeight * (maxLines + 0.5);
    };

    element.style.fontSize = `${pickFontSize({ maxSize, minSize, step: SIZE_STEP, isFitting })}px`;
  };

  // Подбор меняет высоту блока, но не ширину — поэтому заново подбираем только при смене ширины
  const handleResize = (entries: ResizeObserverEntry[]): void => {
    const width = entries[0]?.contentRect.width ?? tracker.width;

    if (width !== tracker.width) {
      tracker.width = width;
      // Подбор меняет высоту наблюдаемого текста. Обновляем его после цикла измерения.
      if (tracker.frame === null) {
        tracker.frame = requestAnimationFrame(() => {
          tracker.frame = null;
          fit();
        });
      }
    }
  };

  const init = (): void => {
    const element = getElement();

    fit();
    tracker.stopWatch = watch(getText, fit, { flush: 'post' });

    if (element !== null && typeof ResizeObserver !== 'undefined') {
      tracker.observer = new ResizeObserver(handleResize);
      tracker.observer.observe(element);
    }
  };

  const destroy = (): void => {
    tracker.stopWatch?.();
    tracker.observer?.disconnect();

    if (tracker.frame !== null) {
      cancelAnimationFrame(tracker.frame);
      tracker.frame = null;
    }

    tracker.stopWatch = null;
    tracker.observer = null;
  };

  return { init, destroy };
};
