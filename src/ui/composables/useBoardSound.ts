import { ref, watch, type Ref } from 'vue';
import { WHEEL_SECTORS } from '@/game/wheel';
import { createSoundPlayer } from '@/platform/audio/createSoundPlayer';
import type { PreviewSound, SoundCue, SoundName, SoundPlayer } from '@/platform/audio/types';
import { getBellSounds } from '@/ui/board/getBellSounds';
import { getCrackleTimes } from '@/ui/board/getCrackleTimes';
import { SPIN_DURATION_MS } from '@/ui/shared/wheelTiming';
import { useSoundSettings, type SoundSettings } from './useSoundSettings';

export type BoardSound = {
  // false — браузер ещё не разрешил окну звучать: нужен клик или клавиша в окне табло (спека 009, FR-7, FR-8)
  isUnlocked: Ref<boolean>;
  play: (cues: SoundCue[]) => void;
  startCrackle: (timesMs: number[]) => void;
  stopCrackle: () => void;
  stopSound: (name: SoundName) => void;
  unlock: () => void;
};

type UseBoardSound = BoardSound & {
  init: () => void;
  destroy: () => void;
};

// Любой жест в окне табло разрешает звук — не только кнопки
const UNLOCK_EVENTS = ['pointerdown', 'keydown'];

const PREVIEW_CRACKLE_TIMES = getCrackleTimes({
  fromRotation: 0,
  toRotation: 5 * 360 + 123,
  sectorCount: WHEEL_SECTORS.length,
  durationMs: SPIN_DURATION_MS,
});

// Звук табло: «Без звука» решается здесь, плеер только играет (specs/009-sound/plan.md)
export const useBoardSound = (): UseBoardSound => {
  const soundSettings = useSoundSettings();
  const isUnlocked = ref(true);

  const holder: { player: SoundPlayer | null; cleanups: (() => void)[] } = { player: null, cleanups: [] };

  const isMuted = (): boolean => soundSettings.settings.value.isMuted;

  const play = (cues: SoundCue[]): void => {
    if (!isMuted() && cues.length > 0) {
      holder.player?.play(cues);
    }
  };

  const startCrackle = (timesMs: number[]): void => {
    if (!isMuted()) {
      holder.player?.playClicks(timesMs);
    }
  };

  const stopCrackle = (): void => holder.player?.stopClicks();

  const stopSound = (name: SoundName): void => holder.player?.stopSound(name);

  const unlock = (): void => holder.player?.unlock();

  const playPreview = (sound: PreviewSound): void => {
    if (sound === 'crackle') {
      startCrackle(PREVIEW_CRACKLE_TIMES);

      return;
    }

    // В прослушке нет переворота клетки, поэтому первый звон играет сразу.
    play(sound === 'bell' ? getBellSounds(3, 0) : [{ name: sound, delayMs: 0 }]);
  };

  // Только новые команды меняют звук, сохранённый запрос при открытии табло не повторяется.
  const handleSettings = (next: SoundSettings, previous: SoundSettings): void => {
    const request = next.request !== null && next.request.id > (previous.request?.id ?? 0) ? next.request : null;

    if ((next.isMuted && !previous.isMuted) || request?.action === 'stop') {
      holder.player?.stopAll();
    }

    if (request !== null && request.action !== 'stop') {
      playPreview(request.action);
    }
  };

  const init = (): void => {
    const player = createSoundPlayer();

    holder.player = player;
    soundSettings.init();
    isUnlocked.value = player.isUnlocked();
    UNLOCK_EVENTS.forEach((eventName) => window.addEventListener(eventName, unlock));

    holder.cleanups = [
      player.subscribeUnlock((value) => {
        isUnlocked.value = value;
      }),
      watch(soundSettings.settings, handleSettings),
      () => UNLOCK_EVENTS.forEach((eventName) => window.removeEventListener(eventName, unlock)),
      soundSettings.destroy,
      player.stopAll,
    ];
  };

  const destroy = (): void => {
    holder.cleanups.forEach((cleanup) => cleanup());
    holder.cleanups = [];
    holder.player = null;
  };

  return { isUnlocked, play, startCrackle, stopCrackle, stopSound, unlock, init, destroy };
};
