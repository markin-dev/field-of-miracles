import { isTypingTarget } from '@/ui/shared/isTypingTarget';

type UseUndoKeyParams = {
  onUndo: () => void;
  isPaused: () => boolean;
};

type UseUndoKey = {
  init: () => void;
  destroy: () => void;
};

// По коду клавиши, а не по букве: в русской раскладке Ctrl+Z — это Ctrl+Я
export const useUndoKey = ({ onUndo, isPaused }: UseUndoKeyParams): UseUndoKey => {
  const handleKeydown = (event: KeyboardEvent): void => {
    const isUndo = event.code === 'KeyZ' && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;

    if (!isUndo || isTypingTarget(event.target) || isPaused()) {
      return;
    }

    event.preventDefault();
    onUndo();
  };

  const init = (): void => window.addEventListener('keydown', handleKeydown);
  const destroy = (): void => window.removeEventListener('keydown', handleKeydown);

  return { init, destroy };
};
