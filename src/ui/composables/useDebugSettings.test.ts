// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEBUG_STORAGE_KEY, useDebugSettings, type DebugSettings } from './useDebugSettings';

const FAKE_SETTINGS: DebugSettings = { isWheelShown: true, isFast: true };

const initSettings = (stored?: string): ReturnType<typeof useDebugSettings> => {
  const debugSettings = useDebugSettings();

  localStorage.clear();

  if (stored !== undefined) {
    localStorage.setItem(DEBUG_STORAGE_KEY, stored);
  }

  debugSettings.init();

  return debugSettings;
};

afterEach(() => vi.clearAllMocks());

describe('useDebugSettings', () => {
  describe('init', () => {
    it.each([
      [1, 0, true],
      [0, 0, false],
      [1, -1, false],
      [1, 0.5, false],
      [1, 999, false],
    ] satisfies [number, number, boolean][])('Should validate preview id %s and index %s', (id, index, isValid) => {
      const wrongLetterPreview = { id, index };
      const { settings } = initSettings(JSON.stringify({ wrongLetterPreview }));

      expect(settings.value.wrongLetterPreview).toEqual(isValid ? wrongLetterPreview : undefined);
    });

    it('Should read saved settings', () => {
      const { settings } = initSettings(JSON.stringify(FAKE_SETTINGS));

      expect(settings.value).toEqual(FAKE_SETTINGS);
    });

    it.each([
      ['nothing saved', undefined],
      ['broken value', 'испорчено'],
      ['wrong types', JSON.stringify({ isWheelShown: 'да', isFast: 1 })],
    ] satisfies [string, string | undefined][])('Should turn everything off for %s', (_title, stored) => {
      const { settings } = initSettings(stored);

      expect(settings.value).toEqual({ isWheelShown: false, isFast: false });
    });
  });

  it('Should save updated settings', () => {
    const { update } = initSettings();

    update({ isFast: true });

    expect(localStorage.getItem(DEBUG_STORAGE_KEY)).toBe(JSON.stringify({ isWheelShown: false, isFast: true }));
  });

  it('Should turn everything off on reset', () => {
    const { settings, reset } = initSettings(JSON.stringify(FAKE_SETTINGS));

    reset();

    expect(settings.value).toEqual({ isWheelShown: false, isFast: false });
  });

  it('Should follow settings changed in another window', () => {
    const { settings } = initSettings();

    localStorage.setItem(DEBUG_STORAGE_KEY, JSON.stringify(FAKE_SETTINGS));
    window.dispatchEvent(new StorageEvent('storage', { key: DEBUG_STORAGE_KEY }));

    expect(settings.value).toEqual(FAKE_SETTINGS);
  });
});
