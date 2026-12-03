// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSoundPlayer } from '@/platform/audio/createSoundPlayer';
import type { SoundCue, SoundPlayer } from '@/platform/audio/types';
import { useBoardSound } from './useBoardSound';
import { SOUND_STORAGE_KEY, type SoundSettings } from './useSoundSettings';

vi.mock('@/platform/audio/createSoundPlayer');

const mockedCreateSoundPlayer = vi.mocked(createSoundPlayer);

const DEFAULT_SOUND_PLAYER: SoundPlayer = {
  play: vi.fn(),
  playClicks: vi.fn(),
  stopClicks: vi.fn(),
  stopSound: vi.fn(),
  stopAll: vi.fn(),
  unlock: vi.fn(),
  isUnlocked: vi.fn(() => false),
  subscribeUnlock: vi.fn(() => () => undefined),
};

mockedCreateSoundPlayer.mockReturnValue(DEFAULT_SOUND_PLAYER);

const FAKE_CUES: SoundCue[] = [{ name: 'bell', delayMs: 300, step: 0 }];
const FAKE_CLICKS = [10, 50, 120];
const SOUND_ON: SoundSettings = { isMuted: false, request: { id: 2, action: 'jingle' } };
const SOUND_OFF: SoundSettings = { ...SOUND_ON, isMuted: true };
const STOP_REQUEST: SoundSettings = { isMuted: false, request: { id: 3, action: 'stop' } };

// Слушатели окна живут до destroy — убираем после каждого теста, чтобы тесты не слышали друг друга
const initedSounds: ReturnType<typeof useBoardSound>[] = [];

const initSound = (stored: SoundSettings = SOUND_ON): ReturnType<typeof useBoardSound> => {
  const boardSound = useBoardSound();

  localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(stored));
  boardSound.init();
  initedSounds.push(boardSound);

  return boardSound;
};

// Пульт поменял настройки в своём окне
const changeSettings = async (settings: SoundSettings): Promise<void> => {
  localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(new StorageEvent('storage', { key: SOUND_STORAGE_KEY }));
  await nextTick();
};

afterEach(() => {
  initedSounds.splice(0).forEach(({ destroy }) => destroy());
  vi.clearAllMocks();
});

describe('useBoardSound', () => {
  describe('isUnlocked', () => {
    it('Should take browser permission from player', () => {
      const { isUnlocked } = initSound();

      expect(isUnlocked.value).toBe(false);
    });

    it('Should follow permission changes', () => {
      const { isUnlocked } = initSound();
      const [onChange] = vi.mocked(DEFAULT_SOUND_PLAYER.subscribeUnlock).mock.calls[0] ?? [];

      onChange?.(true);

      expect(isUnlocked.value).toBe(true);
    });
  });

  describe('play', () => {
    it('Should play cues with valid params', () => {
      const { play } = initSound();

      play(FAKE_CUES);

      expect(DEFAULT_SOUND_PLAYER.play).toHaveBeenCalledWith(FAKE_CUES);
    });

    it('Should stay silent when sound is off', () => {
      const { play } = initSound(SOUND_OFF);

      play(FAKE_CUES);

      expect(DEFAULT_SOUND_PLAYER.play).not.toHaveBeenCalled();
    });
  });

  describe('startCrackle', () => {
    it('Should play clicks with valid params', () => {
      const { startCrackle } = initSound();

      startCrackle(FAKE_CLICKS);

      expect(DEFAULT_SOUND_PLAYER.playClicks).toHaveBeenCalledWith(FAKE_CLICKS);
    });

    it('Should stay silent when sound is off', () => {
      const { startCrackle } = initSound(SOUND_OFF);

      startCrackle(FAKE_CLICKS);

      expect(DEFAULT_SOUND_PLAYER.playClicks).not.toHaveBeenCalled();
    });
  });

  it('Should stop clicks', () => {
    const { stopCrackle } = initSound();

    stopCrackle();

    expect(DEFAULT_SOUND_PLAYER.stopClicks).toHaveBeenCalledOnce();
  });

  it('Should stop the winner ovation', () => {
    const { stopSound } = initSound();

    stopSound('winner');

    expect(DEFAULT_SOUND_PLAYER.stopSound).toHaveBeenCalledWith('winner');
  });

  it('Should ask player for permission', () => {
    const { unlock } = initSound();

    unlock();

    expect(DEFAULT_SOUND_PLAYER.unlock).toHaveBeenCalledOnce();
  });

  describe('init', () => {
    it.each([['pointerdown'], ['keydown']])('Should ask for permission on %s in board window', (eventName) => {
      initSound();

      window.dispatchEvent(new Event(eventName));

      expect(DEFAULT_SOUND_PLAYER.unlock).toHaveBeenCalledOnce();
    });

    it('Should silence everything when sound is turned off', async () => {
      initSound();

      await changeSettings(SOUND_OFF);

      expect(DEFAULT_SOUND_PLAYER.stopAll).toHaveBeenCalledOnce();
    });

    it('Should stop all scheduled and playing sounds on request', async () => {
      initSound();

      await changeSettings(STOP_REQUEST);

      expect(DEFAULT_SOUND_PLAYER.stopAll).toHaveBeenCalledOnce();
    });

    it('Should play the next preview after stopping all sounds', async () => {
      initSound();

      await changeSettings(STOP_REQUEST);
      await changeSettings({ ...SOUND_ON, request: { id: 4, action: 'jingle' } });

      expect(DEFAULT_SOUND_PLAYER.play).toHaveBeenCalledWith([{ name: 'jingle', delayMs: 0 }]);
    });

    it('Should ignore a stop request saved before the board opened', async () => {
      initSound(STOP_REQUEST);

      await changeSettings(STOP_REQUEST);

      expect(DEFAULT_SOUND_PLAYER.stopAll).not.toHaveBeenCalled();
    });

    it('Should play the jingle on a new request', async () => {
      initSound();

      await changeSettings({ ...SOUND_ON, request: { id: 3, action: 'jingle' } });

      expect(DEFAULT_SOUND_PLAYER.play).toHaveBeenCalledWith([{ name: 'jingle', delayMs: 0 }]);
    });

    it('Should play a full crackle preview', async () => {
      initSound();

      await changeSettings({ ...SOUND_ON, request: { id: 3, action: 'crackle' } });

      expect(DEFAULT_SOUND_PLAYER.playClicks).toHaveBeenCalledWith(expect.arrayContaining([expect.any(Number)]));
    });

    it('Should play three rising bells on a preview request', async () => {
      initSound();

      await changeSettings({ ...SOUND_ON, request: { id: 3, action: 'bell' } });

      expect(DEFAULT_SOUND_PLAYER.play).toHaveBeenCalledWith([
        { name: 'bell', delayMs: 0, step: 0 },
        { name: 'bell', delayMs: 150, step: 1 },
        { name: 'bell', delayMs: 300, step: 2 },
      ]);
    });

    it('Should ignore preview requests while muted', async () => {
      initSound(SOUND_OFF);

      await changeSettings({ ...SOUND_OFF, request: { id: 3, action: 'winner' } });

      expect(DEFAULT_SOUND_PLAYER.play).not.toHaveBeenCalled();
    });

    it('Should not play a preview requested before board opened', async () => {
      initSound();

      await changeSettings(SOUND_ON);

      expect(DEFAULT_SOUND_PLAYER.play).not.toHaveBeenCalled();
    });
  });

  describe('destroy', () => {
    it('Should stop asking for permission on gestures', () => {
      const { destroy } = initSound();

      destroy();
      window.dispatchEvent(new Event('pointerdown'));

      expect(DEFAULT_SOUND_PLAYER.unlock).not.toHaveBeenCalled();
    });

    it('Should silence everything', () => {
      const { destroy } = initSound();

      destroy();

      expect(DEFAULT_SOUND_PLAYER.stopAll).toHaveBeenCalledOnce();
    });
  });
});
