// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStoredValue } from './readStoredValue';
import { writeStoredValue } from './writeStoredValue';

const KEY = 'test:game';
const FAKE_VALUE = { teams: ['Ёлочки'] };

afterEach(() => vi.clearAllMocks());

describe('readStoredValue', () => {
  it('Should read value written by writeStoredValue', () => {
    localStorage.clear();
    writeStoredValue({ key: KEY, value: FAKE_VALUE });

    expect(readStoredValue(KEY)).toEqual(FAKE_VALUE);
  });

  it('Should return null when nothing is saved', () => {
    localStorage.clear();

    expect(readStoredValue(KEY)).toBeNull();
  });
});
