import { ALPHABET } from '@/game/round/alphabet';
import { normalizeLetter } from '@/game/round/normalizeLetter';

type UseLetterKeysParams = {
  onLetter: (letter: string) => void;
  // Пока открыто подтверждение, буквы не попадают в игру
  isPaused: () => boolean;
};

type UseLetterKeys = {
  init: () => void;
  destroy: () => void;
};

const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLElement && target.isContentEditable);

export const useLetterKeys = ({ onLetter, isPaused }: UseLetterKeysParams): UseLetterKeys => {
  const handleKeydown = (event: KeyboardEvent): void => {
    const isModified = event.ctrlKey || event.altKey || event.metaKey;

    if (isPaused() || isModified || event.repeat || event.key.length !== 1 || isTypingTarget(event.target)) {
      return;
    }

    const letter = normalizeLetter(event.key);

    if (ALPHABET.includes(letter)) {
      event.preventDefault();
      onLetter(letter);
    }
  };

  const init = (): void => window.addEventListener('keydown', handleKeydown);
  const destroy = (): void => window.removeEventListener('keydown', handleKeydown);

  return { init, destroy };
};
