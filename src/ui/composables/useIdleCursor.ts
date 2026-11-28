import { ref, type Ref } from 'vue';

type UseIdleCursor = {
  isCursorHidden: Ref<boolean>;
  init: () => void;
  destroy: () => void;
};

export const useIdleCursor = ({ delayMs }: { delayMs: number }): UseIdleCursor => {
  const isCursorHidden = ref(false);
  const timer: { id: ReturnType<typeof setTimeout> | null } = { id: null };

  const clearTimer = (): void => {
    if (timer.id !== null) {
      clearTimeout(timer.id);
    }

    timer.id = null;
  };

  const restart = (): void => {
    clearTimer();
    isCursorHidden.value = false;

    timer.id = setTimeout(() => {
      isCursorHidden.value = true;
    }, delayMs);
  };

  const init = (): void => {
    window.addEventListener('mousemove', restart);
    restart();
  };

  const destroy = (): void => {
    window.removeEventListener('mousemove', restart);
    clearTimer();
  };

  return { isCursorHidden, init, destroy };
};
