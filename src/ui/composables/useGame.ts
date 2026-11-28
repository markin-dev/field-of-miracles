import { shallowRef, type Ref } from 'vue';
import { applyAction } from '@/game/applyAction';
import { createInitialState } from '@/game/createInitialState';
import { parseGameState } from '@/game/parseGameState';
import type { GameAction, GameState } from '@/game/types';
import { readStoredValue } from '@/platform/storage/readStoredValue';
import { subscribeStoredValue } from '@/platform/storage/subscribeStoredValue';
import { writeStoredValue } from '@/platform/storage/writeStoredValue';

type UseGame = {
  state: Ref<GameState>;
  dispatch: (action: GameAction) => void;
  init: () => void;
  destroy: () => void;
};

export const GAME_STORAGE_KEY = 'field-of-miracles:game';

// Пульт меняет игру через dispatch, табло только читает — и получает изменения по событию storage
export const useGame = (): UseGame => {
  // shallowRef: состояние никогда не мутируется, а заменяется целиком
  const state = shallowRef<GameState>(createInitialState());
  const subscription: { unsubscribe: (() => void) | null } = { unsubscribe: null };

  const load = (value: unknown): void => {
    state.value = parseGameState(value) ?? createInitialState();
  };

  const dispatch = (action: GameAction): void => {
    state.value = applyAction(state.value, action);
    writeStoredValue({ key: GAME_STORAGE_KEY, value: state.value });
  };

  const init = (): void => {
    load(readStoredValue(GAME_STORAGE_KEY));
    subscription.unsubscribe = subscribeStoredValue({ key: GAME_STORAGE_KEY, onChange: load });
  };

  const destroy = (): void => {
    subscription.unsubscribe?.();
    subscription.unsubscribe = null;
  };

  return { state, dispatch, init, destroy };
};
