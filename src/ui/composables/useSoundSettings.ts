import { shallowRef, type Ref } from 'vue';
import { SOUND_FILES } from '@/platform/audio/soundFiles';
import type { PreviewSound } from '@/platform/audio/types';
import { readStoredValue } from '@/platform/storage/readStoredValue';
import { subscribeStoredValue } from '@/platform/storage/subscribeStoredValue';
import { writeStoredValue } from '@/platform/storage/writeStoredValue';

type SoundRequest = {
  id: number;
  action: PreviewSound | 'stop';
};

export type SoundSettings = {
  // «Без звука» на пульте (спека 009, FR-9)
  isMuted: boolean;
  // Одноразовая команда для табло с пульта (спека 009, FR-11, FR-13 и FR-16)
  request: SoundRequest | null;
};

type UseSoundSettings = {
  settings: Ref<SoundSettings>;
  toggleMuted: () => void;
  requestPreview: (sound: PreviewSound) => void;
  requestStop: () => void;
  init: () => void;
  destroy: () => void;
};

// Настройка экрана, а не игры: отдельный ключ — отмена и новая игра её не трогают (docs/architecture.md, «Состояние и окна»)
export const SOUND_STORAGE_KEY = 'field-of-miracles:sound';

const DEFAULT_SOUND_SETTINGS: SoundSettings = { isMuted: false, request: null };

const isPreviewSound = (value: unknown): value is PreviewSound =>
  value === 'crackle' || SOUND_FILES.some(({ name }) => name !== 'click' && name === value);

const parseRequest = (value: unknown): SoundRequest | null => {
  if (typeof value !== 'object' || value === null || !('id' in value)) {
    return null;
  }

  const { id } = value;
  const action = 'action' in value ? value.action : 'sound' in value ? value.sound : null;

  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 && (action === 'stop' || isPreviewSound(action))
    ? { id, action }
    : null;
};

const parseSoundSettings = (value: unknown): SoundSettings => {
  if (typeof value !== 'object' || value === null) {
    return DEFAULT_SOUND_SETTINGS;
  }

  return {
    isMuted: 'isMuted' in value && value.isMuted === true,
    request: parseRequest('request' in value ? value.request : 'preview' in value ? value.preview : null),
  };
};

// Пульт пишет, табло читает по событию storage — как настройки админской панели
export const useSoundSettings = (): UseSoundSettings => {
  const settings = shallowRef<SoundSettings>(DEFAULT_SOUND_SETTINGS);
  const subscription: { unsubscribe: (() => void) | null } = { unsubscribe: null };

  const save = (next: SoundSettings): void => {
    settings.value = next;
    writeStoredValue({ key: SOUND_STORAGE_KEY, value: next });
  };

  const toggleMuted = (): void => save({ ...settings.value, isMuted: !settings.value.isMuted });

  const request = (action: SoundRequest['action']): void =>
    save({ ...settings.value, request: { id: (settings.value.request?.id ?? 0) + 1, action } });

  const requestPreview = (sound: PreviewSound): void => {
    if (!settings.value.isMuted) {
      request(sound);
    }
  };

  const requestStop = (): void => request('stop');

  const load = (value: unknown): void => {
    settings.value = parseSoundSettings(value);
  };

  const init = (): void => {
    load(readStoredValue(SOUND_STORAGE_KEY));
    subscription.unsubscribe = subscribeStoredValue({ key: SOUND_STORAGE_KEY, onChange: load });
  };

  const destroy = (): void => {
    subscription.unsubscribe?.();
    subscription.unsubscribe = null;
  };

  return { settings, toggleMuted, requestPreview, requestStop, init, destroy };
};
