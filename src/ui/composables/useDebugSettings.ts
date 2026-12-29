import { shallowRef, type Ref } from 'vue';
import { GAME_CONFIG } from '@/game/config';
import { readStoredValue } from '@/platform/storage/readStoredValue';
import { subscribeStoredValue } from '@/platform/storage/subscribeStoredValue';
import { writeStoredValue } from '@/platform/storage/writeStoredValue';

export type WrongLetterPreview = {
  id: number;
  index: number;
};

export type DebugSettings = {
  wrongLetterPreview?: WrongLetterPreview;
  // Барабан на табло неподвижно (спека 007, FR-4)
  isWheelShown: boolean;
  // Барабан в DEBUG_SPEED раз быстрее (спека 007, FR-6)
  isFast: boolean;
};

type UseDebugSettings = {
  settings: Ref<DebugSettings>;
  update: (changes: Partial<DebugSettings>) => void;
  reset: () => void;
  init: () => void;
  destroy: () => void;
};

// Настройки экрана, а не игры: отдельный ключ, отмена их не касается (docs/architecture.md, «Состояние и окна»)
export const DEBUG_STORAGE_KEY = 'field-of-miracles:debug';
export const DEBUG_SPEED = 5;

const DEFAULT_DEBUG_SETTINGS: DebugSettings = { isWheelShown: false, isFast: false };

const isWrongLetterPreview = (value: unknown): value is WrongLetterPreview =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  typeof value.id === 'number' &&
  Number.isSafeInteger(value.id) &&
  value.id > 0 &&
  'index' in value &&
  typeof value.index === 'number' &&
  Number.isInteger(value.index) &&
  value.index >= 0 &&
  value.index < GAME_CONFIG.wrongLetterMessages.length;

const parseDebugSettings = (value: unknown): DebugSettings => {
  if (typeof value !== 'object' || value === null) {
    return DEFAULT_DEBUG_SETTINGS;
  }

  const preview = 'wrongLetterPreview' in value ? value.wrongLetterPreview : undefined;

  return {
    wrongLetterPreview: isWrongLetterPreview(preview) ? preview : undefined,
    isWheelShown: 'isWheelShown' in value && value.isWheelShown === true,
    isFast: 'isFast' in value && value.isFast === true,
  };
};

// Пульт пишет, табло читает по событию storage — как состояние игры
export const useDebugSettings = (): UseDebugSettings => {
  const settings = shallowRef<DebugSettings>(DEFAULT_DEBUG_SETTINGS);
  const subscription: { unsubscribe: (() => void) | null } = { unsubscribe: null };

  const save = (next: DebugSettings): void => {
    settings.value = next;
    writeStoredValue({ key: DEBUG_STORAGE_KEY, value: next });
  };

  const update = (changes: Partial<DebugSettings>): void => save({ ...settings.value, ...changes });

  // Пульт без метки выключает отладку, чтобы она не осталась к празднику (спека 007, FR-13)
  const reset = (): void => save(DEFAULT_DEBUG_SETTINGS);

  const load = (value: unknown): void => {
    settings.value = parseDebugSettings(value);
  };

  const init = (): void => {
    load(readStoredValue(DEBUG_STORAGE_KEY));
    subscription.unsubscribe = subscribeStoredValue({ key: DEBUG_STORAGE_KEY, onChange: load });
  };

  const destroy = (): void => {
    subscription.unsubscribe?.();
    subscription.unsubscribe = null;
  };

  return { settings, update, reset, init, destroy };
};
