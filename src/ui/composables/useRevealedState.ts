import { computed, shallowRef, watch, type Ref } from 'vue';
import type { GameState } from '@/game/types';

type UseRevealedStateParams = {
  getState: () => GameState;
  isSpinning: () => boolean;
};

type UseRevealedState = {
  revealedState: Ref<GameState>;
  init: () => void;
  destroy: () => void;
};

// Сектор срабатывает в момент вращения, а показывается после остановки: пока барабан крутится,
// экран видит состояние до вращения — сгоревшие очки и переход хода не раскрывают итог (спека 005, FR-18)
export const useRevealedState = ({ getState, isSpinning }: UseRevealedStateParams): UseRevealedState => {
  const stateBeforeSpin = shallowRef<GameState | null>(null);
  const watcher: { stop: (() => void) | null } = { stop: null };

  const revealedState = computed(() =>
    isSpinning() && stateBeforeSpin.value !== null ? stateBeforeSpin.value : getState(),
  );

  const init = (): void => {
    watcher.stop = watch(getState, (next, previous) => {
      stateBeforeSpin.value = next.spinCount > previous.spinCount ? previous : null;
    });
  };

  const destroy = (): void => {
    watcher.stop?.();
    watcher.stop = null;
  };

  return { revealedState, init, destroy };
};
