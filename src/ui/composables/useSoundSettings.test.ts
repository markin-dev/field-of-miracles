// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SOUND_STORAGE_KEY, useSoundSettings, type SoundSettings } from './useSoundSettings';

const FAKE_SETTINGS: SoundSettings = { isMuted: true, request: { id: 4, action: 'jingle' } };

const initSettings = (stored?: string): ReturnType<typeof useSoundSettings> => {
  const soundSettings = useSoundSettings();

  localStorage.clear();

  if (stored !== undefined) {
    localStorage.setItem(SOUND_STORAGE_KEY, stored);
  }

  soundSettings.init();

  return soundSettings;
};

afterEach(() => vi.clearAllMocks());

describe('useSoundSettings', () => {
  describe('init', () => {
    it('Should read saved settings', () => {
      const { settings } = initSettings(JSON.stringify(FAKE_SETTINGS));

      expect(settings.value).toEqual(FAKE_SETTINGS);
    });

    it.each([
      ['nothing saved', undefined],
      ['broken value', 'испорчено'],
      ['wrong types', JSON.stringify({ isMuted: 'да', request: { id: -2, action: 'jingle' } })],
      ['unknown sound', JSON.stringify({ isMuted: false, request: { id: 2, action: 'test' } })],
    ] satisfies [string, string | undefined][])('Should turn sound on for %s', (_title, stored) => {
      const { settings } = initSettings(stored);

      expect(settings.value).toEqual({ isMuted: false, request: null });
    });

    it('Should keep muted sound saved by the previous version', () => {
      const { settings } = initSettings(JSON.stringify({ isMuted: true, testCount: 4 }));

      expect(settings.value).toEqual({ isMuted: true, request: null });
    });

    it('Should read the previous preview format', () => {
      const { settings } = initSettings(JSON.stringify({ isMuted: true, preview: { id: 4, sound: 'jingle' } }));

      expect(settings.value).toEqual(FAKE_SETTINGS);
    });
  });

  describe('toggleMuted', () => {
    it('Should save muted sound', () => {
      const { toggleMuted } = initSettings();

      toggleMuted();

      expect(localStorage.getItem(SOUND_STORAGE_KEY)).toBe(JSON.stringify({ isMuted: true, request: null }));
    });

    it('Should turn sound back on', () => {
      const { settings, toggleMuted } = initSettings(JSON.stringify(FAKE_SETTINGS));

      toggleMuted();

      expect(settings.value.isMuted).toBe(false);
    });
  });

  describe('requestPreview', () => {
    it('Should save next preview for the chosen sound', () => {
      const { requestPreview } = initSettings(JSON.stringify({ ...FAKE_SETTINGS, isMuted: false }));

      requestPreview('crackle');

      expect(localStorage.getItem(SOUND_STORAGE_KEY)).toBe(JSON.stringify({ isMuted: false, request: { id: 5, action: 'crackle' } }));
    });

    it('Should ignore requests while muted', () => {
      const { settings, requestPreview } = initSettings(JSON.stringify(FAKE_SETTINGS));

      requestPreview('winner');

      expect(settings.value).toEqual(FAKE_SETTINGS);
    });
  });

  it('Should replace the previous preview with a one-time stop request', () => {
    const { requestStop, settings } = initSettings(JSON.stringify({ ...FAKE_SETTINGS, isMuted: false }));

    requestStop();

    expect(settings.value).toEqual({ isMuted: false, request: { id: 5, action: 'stop' } });
  });

  it('Should follow settings changed in another window', () => {
    const { settings } = initSettings();

    localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(FAKE_SETTINGS));
    window.dispatchEvent(new StorageEvent('storage', { key: SOUND_STORAGE_KEY }));

    expect(settings.value).toEqual(FAKE_SETTINGS);
  });

  it('Should stop following other windows after destroy', () => {
    const { settings, destroy } = initSettings();

    destroy();
    localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(FAKE_SETTINGS));
    window.dispatchEvent(new StorageEvent('storage', { key: SOUND_STORAGE_KEY }));

    expect(settings.value.isMuted).toBe(false);
  });
});
