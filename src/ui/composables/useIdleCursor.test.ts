// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useIdleCursor } from './useIdleCursor';

const DELAY_MS = 2000;

vi.useFakeTimers();

const initIdleCursor = (): ReturnType<typeof useIdleCursor> => {
  const idleCursor = useIdleCursor({ delayMs: DELAY_MS });

  idleCursor.init();

  return idleCursor;
};

const moveMouse = (): void => {
  window.dispatchEvent(new MouseEvent('mousemove'));
};

afterEach(() => vi.clearAllMocks());

describe('useIdleCursor', () => {
  describe('isCursorHidden', () => {
    it('Should be false right after init', () => {
      const { isCursorHidden } = initIdleCursor();

      expect(isCursorHidden.value).toBe(false);
    });

    it('Should be true after delay without mouse movement', () => {
      const { isCursorHidden } = initIdleCursor();

      vi.advanceTimersByTime(DELAY_MS);

      expect(isCursorHidden.value).toBe(true);
    });

    it('Should be false after mouse movement when cursor was hidden', () => {
      const { isCursorHidden } = initIdleCursor();

      vi.advanceTimersByTime(DELAY_MS);
      moveMouse();

      expect(isCursorHidden.value).toBe(false);
    });

    it('Should stay false when mouse moves before delay ends', () => {
      const { isCursorHidden } = initIdleCursor();

      vi.advanceTimersByTime(DELAY_MS - 1);
      moveMouse();
      vi.advanceTimersByTime(DELAY_MS - 1);

      expect(isCursorHidden.value).toBe(false);
    });
  });

  describe('destroy', () => {
    it('Should stop hiding cursor', () => {
      const { isCursorHidden, destroy } = initIdleCursor();

      destroy();
      vi.advanceTimersByTime(DELAY_MS);

      expect(isCursorHidden.value).toBe(false);
    });
  });
});
