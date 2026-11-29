import { computed, shallowRef, type Ref } from 'vue';
import { applyAction } from '@/game/applyAction';
import { createInitialState } from '@/game/createInitialState';
import { parseGameState } from '@/game/parseGameState';
import type { GameAction, GameState } from '@/game/types';
import { updateHistory } from '@/game/updateHistory';
import { readStoredValue } from '@/platform/storage/readStoredValue';
import { subscribeStoredValue } from '@/platform/storage/subscribeStoredValue';
import { writeStoredValue } from '@/platform/storage/writeStoredValue';

type UseGame = {
  state: Ref<GameState>;
  canUndo: Ref<boolean>;
  dispatch: (action: GameAction) => void;
  undo: () => void;
  init: () => void;
  destroy: () => void;
};

export const GAME_STORAGE_KEY = 'field-of-miracles:game';

// Стопка отмен — отдельным ключом: табло её не читает (docs/architecture.md, «Состояние и окна»)
export const HISTORY_STORAGE_KEY = 'field-of-miracles:history';

const parseHistory = (value: unknown): GameState[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  const states = value.map(parseGameState);

  // Хотя бы одно испорчено — отмена ненадёжна, начинаем стопку заново
  const validStates = states.filter((state): state is GameState => state !== null);

  return validStates.length === states.length ? validStates : [];
};

// Пульт меняет игру через dispatch, табло только читает — и получает изменения по событию storage
export const useGame = (): UseGame => {
  // shallowRef: состояние никогда не мутируется, а заменяется целиком
  const state = shallowRef<GameState>(createInitialState());
  const history = shallowRef<GameState[]>([]);
  const canUndo = computed(() => history.value.length > 0);
  const subscription: { unsubscribe: (() => void) | null } = { unsubscribe: null };

  const save = ({ nextState, nextHistory }: { nextState: GameState; nextHistory: GameState[] }): void => {
    state.value = nextState;
    history.value = nextHistory;
    writeStoredValue({ key: HISTORY_STORAGE_KEY, value: nextHistory });
    writeStoredValue({ key: GAME_STORAGE_KEY, value: nextState });
  };

  const load = (value: unknown): void => {
    state.value = parseGameState(value) ?? createInitialState();
  };

  const dispatch = (action: GameAction): void => {
    const nextState = applyAction(state.value, action);

    save({ nextState, nextHistory: updateHistory({ history: history.value, previous: state.value, next: nextState }) });
  };

  const undo = (): void => {
    const previous = history.value.at(-1);

    if (previous !== undefined) {
      save({ nextState: previous, nextHistory: history.value.slice(0, -1) });
    }
  };

  const init = (): void => {
    load(readStoredValue(GAME_STORAGE_KEY));
    history.value = parseHistory(readStoredValue(HISTORY_STORAGE_KEY));
    subscription.unsubscribe = subscribeStoredValue({ key: GAME_STORAGE_KEY, onChange: load });
  };

  const destroy = (): void => {
    subscription.unsubscribe?.();
    subscription.unsubscribe = null;
  };

  return { state, canUndo, dispatch, undo, init, destroy };
};
