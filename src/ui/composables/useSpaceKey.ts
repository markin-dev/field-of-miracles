import { isTypingTarget } from '@/ui/shared/isTypingTarget';

type UseSpaceKeyParams = {
  onSpace: () => void;
  isPaused: () => boolean;
};

type UseSpaceKey = {
  init: () => void;
  destroy: () => void;
};

const isSpace = (event: KeyboardEvent): boolean => event.key === ' ' && !isTypingTarget(event.target);

export const useSpaceKey = ({ onSpace, isPaused }: UseSpaceKeyParams): UseSpaceKey => {
  // preventDefault и на keydown, и на keyup: иначе пробел «нажмёт» кнопку с фокусом или прокрутит страницу
  const handleKeydown = (event: KeyboardEvent): void => {
    if (!isSpace(event)) {
      return;
    }

    event.preventDefault();

    if (!isPaused() && !event.repeat) {
      onSpace();
    }
  };

  const handleKeyup = (event: KeyboardEvent): void => {
    if (isSpace(event)) {
      event.preventDefault();
    }
  };

  const init = (): void => {
    window.addEventListener('keydown', handleKeydown);
    window.addEventListener('keyup', handleKeyup);
  };

  const destroy = (): void => {
    window.removeEventListener('keydown', handleKeydown);
    window.removeEventListener('keyup', handleKeyup);
  };

  return { init, destroy };
};
