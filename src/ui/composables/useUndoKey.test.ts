// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useUndoKey } from './useUndoKey';

const initUndoKey = ({ isPaused = false }: { isPaused?: boolean } = {}): { onUndo: ReturnType<typeof vi.fn>; destroy: () => void } => {
  const onUndo = vi.fn();
  const { init, destroy } = useUndoKey({ onUndo, isPaused: () => isPaused });

  init();

  return { onUndo, destroy };
};

const press = (init: KeyboardEventInit): void => {
  window.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
};

afterEach(() => vi.clearAllMocks());

describe('useUndoKey', () => {
  it.each([
    ['Ctrl+Z', { code: 'KeyZ', key: 'z', ctrlKey: true }],
    ['Ctrl+Я in russian layout', { code: 'KeyZ', key: 'я', ctrlKey: true }],
    ['Cmd+Z', { code: 'KeyZ', key: 'z', metaKey: true }],
  ] satisfies [string, KeyboardEventInit][])('Should undo on %s', (_title, init) => {
    const { onUndo, destroy } = initUndoKey();

    press(init);
    destroy();

    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Z without Ctrl', { code: 'KeyZ', key: 'z' }],
    ['Ctrl+Shift+Z', { code: 'KeyZ', key: 'Z', ctrlKey: true, shiftKey: true }],
  ] satisfies [string, KeyboardEventInit][])('Should ignore %s', (_title, init) => {
    const { onUndo, destroy } = initUndoKey();

    press(init);
    destroy();

    expect(onUndo).not.toHaveBeenCalled();
  });

  it('Should ignore Ctrl+Z while paused', () => {
    const { onUndo, destroy } = initUndoKey({ isPaused: true });

    press({ code: 'KeyZ', key: 'z', ctrlKey: true });
    destroy();

    expect(onUndo).not.toHaveBeenCalled();
  });
});
