// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLetterKeys } from './useLetterKeys';

type InitParams = {
  isPaused?: boolean;
};

const initLetterKeys = ({ isPaused = false }: InitParams = {}): { onLetter: ReturnType<typeof vi.fn>; destroy: () => void } => {
  const onLetter = vi.fn();
  const { init, destroy } = useLetterKeys({ onLetter, isPaused: () => isPaused });

  init();

  return { onLetter, destroy };
};

const press = (init: KeyboardEventInit, target: EventTarget = window): void => {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
};

afterEach(() => vi.clearAllMocks());

describe('useLetterKeys', () => {
  it.each([
    ['а', 'А'],
    ['Я', 'Я'],
    ['ё', 'Е'],
  ] satisfies [string, string][])('Should send letter for key "%s"', (key, expected) => {
    const { onLetter, destroy } = initLetterKeys();

    press({ key });
    destroy();

    expect(onLetter).toHaveBeenCalledWith(expected);
  });

  it.each([
    ['latin letter', { key: 'f' }],
    ['digit', { key: '1' }],
    ['special key', { key: 'Enter' }],
    ['shortcut with Ctrl', { key: 'с', ctrlKey: true }],
    ['held key', { key: 'а', repeat: true }],
  ] satisfies [string, KeyboardEventInit][])('Should ignore %s', (_title, init) => {
    const { onLetter, destroy } = initLetterKeys();

    press(init);
    destroy();

    expect(onLetter).not.toHaveBeenCalled();
  });

  it('Should ignore keys while paused', () => {
    const { onLetter, destroy } = initLetterKeys({ isPaused: true });

    press({ key: 'а' });
    destroy();

    expect(onLetter).not.toHaveBeenCalled();
  });

  it.each(['input', 'select'])('Should ignore typing in %s', (tag) => {
    const { onLetter, destroy } = initLetterKeys();
    const input = document.createElement(tag);

    document.body.append(input);
    press({ key: 'а' }, input);
    input.remove();
    destroy();

    expect(onLetter).not.toHaveBeenCalled();
  });

  it('Should stop listening after destroy', () => {
    const { onLetter, destroy } = initLetterKeys();

    destroy();
    press({ key: 'а' });

    expect(onLetter).not.toHaveBeenCalled();
  });
});
