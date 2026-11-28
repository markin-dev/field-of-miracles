// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { subscribeStoredValue } from './subscribeStoredValue';

const KEY = 'test:game';
const FAKE_VALUE = { teams: ['Ёлочки'] };

const subscribe = (): ReturnType<typeof vi.fn> => {
  const onChange = vi.fn();

  localStorage.clear();
  subscribeStoredValue({ key: KEY, onChange });

  return onChange;
};

afterEach(() => vi.clearAllMocks());

describe('subscribeStoredValue', () => {
  it('Should call onChange with stored value on storage event for key', () => {
    const onChange = subscribe();

    localStorage.setItem(KEY, JSON.stringify(FAKE_VALUE));
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));

    expect(onChange).toHaveBeenCalledWith(FAKE_VALUE);
  });

  it('Should ignore storage event for other key', () => {
    const onChange = subscribe();

    window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('Should call onChange with null when storage is cleared', () => {
    const onChange = subscribe();

    window.dispatchEvent(new StorageEvent('storage', { key: null }));

    expect(onChange).toHaveBeenCalledWith(null);
  });
});
