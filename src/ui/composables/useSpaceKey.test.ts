// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSpaceKey } from './useSpaceKey';

const initSpaceKey = ({ isPaused = false }: { isPaused?: boolean } = {}): { onSpace: ReturnType<typeof vi.fn>; destroy: () => void } => {
  const onSpace = vi.fn();
  const { init, destroy } = useSpaceKey({ onSpace, isPaused: () => isPaused });

  init();

  return { onSpace, destroy };
};

const press = (init: KeyboardEventInit, target: EventTarget = window): void => {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
};

afterEach(() => vi.clearAllMocks());

describe('useSpaceKey', () => {
  it('Should call onSpace on space', () => {
    const { onSpace, destroy } = initSpaceKey();

    press({ key: ' ' });
    destroy();

    expect(onSpace).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['other key', { key: 'а' }],
    ['held space', { key: ' ', repeat: true }],
  ] satisfies [string, KeyboardEventInit][])('Should ignore %s', (_title, init) => {
    const { onSpace, destroy } = initSpaceKey();

    press(init);
    destroy();

    expect(onSpace).not.toHaveBeenCalled();
  });

  it('Should ignore space while paused', () => {
    const { onSpace, destroy } = initSpaceKey({ isPaused: true });

    press({ key: ' ' });
    destroy();

    expect(onSpace).not.toHaveBeenCalled();
  });

  it.each(['input', 'select'])('Should ignore space typed in %s', (tag) => {
    const { onSpace, destroy } = initSpaceKey();
    const input = document.createElement(tag);

    document.body.append(input);
    press({ key: ' ' }, input);
    input.remove();
    destroy();

    expect(onSpace).not.toHaveBeenCalled();
  });

  it('Should prevent default space action', () => {
    const { destroy } = initSpaceKey();
    const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true });

    window.dispatchEvent(event);
    destroy();

    expect(event.defaultPrevented).toBe(true);
  });
});
