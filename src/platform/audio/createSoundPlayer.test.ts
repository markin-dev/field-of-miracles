import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSoundPlayer } from './createSoundPlayer';

afterEach(() => vi.clearAllMocks());

describe('createSoundPlayer', () => {
  it('Should report sound as allowed when browser has no Web Audio', () => {
    expect(createSoundPlayer().isUnlocked()).toBe(true);
  });
});
