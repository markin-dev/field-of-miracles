import { getBellPlaybackRate } from './getBellPlaybackRate';
import { loadSoundBuffers } from './loadSoundBuffers';
import type { SoundCue, SoundFileName, SoundPlayer } from './types';

const FADE_OUT_S = 0.06;
const WINNER_ATTACK_S = 0.03;
const WINNER_RELEASE_S = 0.6;

type PlayingSound = {
  name: SoundFileName;
  source: AudioBufferSourceNode;
  gain: GainNode;
  at: number;
};

type PlaySample = {
  name: SoundFileName;
  at: number;
  rate?: number;
};

// Без Web Audio служебная кнопка разблокировки бесполезна.
const SILENT_PLAYER: SoundPlayer = {
  play: () => undefined,
  playClicks: () => undefined,
  stopClicks: () => undefined,
  stopSound: () => undefined,
  stopAll: () => undefined,
  unlock: () => undefined,
  isUnlocked: () => true,
  subscribeUnlock: () => () => undefined,
};

const createLimiter = (context: AudioContext): DynamicsCompressorNode => {
  const limiter = context.createDynamicsCompressor();

  limiter.threshold.value = -10;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.1;

  return limiter;
};

export const createSoundPlayer = (): SoundPlayer => {
  if (typeof AudioContext === 'undefined') {
    return SILENT_PLAYER;
  }

  const context = new AudioContext();
  const limiter = createLimiter(context);
  const buffers = loadSoundBuffers(context);
  const playing = new Set<PlayingSound>();

  limiter.connect(context.destination);

  const playSample = ({ name, at, rate = 1 }: PlaySample): void => {
    const sample = buffers.get(name);

    if (context.state !== 'running' || sample === undefined) {
      return;
    }

    const { buffer, startOffsetS } = sample;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const sound = { name, source, gain, at };

    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(gain).connect(limiter);

    if (name === 'winner') {
      const end = at + buffer.duration - startOffsetS;

      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(1, at + WINNER_ATTACK_S);
      gain.gain.setValueAtTime(1, end - WINNER_RELEASE_S);
      gain.gain.linearRampToValueAtTime(0, end);
    }

    source.onended = () => {
      playing.delete(sound);
      source.disconnect();
      gain.disconnect();
    };

    playing.add(sound);
    source.start(at, startOffsetS);
  };

  const stop = (name?: SoundFileName): void => {
    const now = context.currentTime;

    for (const sound of playing) {
      if (name !== undefined && sound.name !== name) {
        continue;
      }

      playing.delete(sound);

      if (sound.at > now) {
        sound.source.stop(now);

        continue;
      }

      sound.gain.gain.cancelAndHoldAtTime(now);
      sound.gain.gain.linearRampToValueAtTime(0, now + FADE_OUT_S);
      sound.source.stop(now + FADE_OUT_S);
    }
  };

  const play = (cues: SoundCue[]): void => {
    const start = context.currentTime;

    cues.forEach((cue) => {
      playSample({
        name: cue.name,
        at: start + cue.delayMs / 1000,
        rate: cue.name === 'bell' ? getBellPlaybackRate(cue.step) : 1,
      });
    });
  };

  const stopClicks = (): void => stop('click');

  // Щелчки планируются по часам аудиоконтекста, чтобы совпадать с движением барабана.
  const playClicks = (timesMs: number[]): void => {
    stopClicks();

    const start = context.currentTime;

    timesMs.forEach((timeMs) => playSample({ name: 'click', at: start + timeMs / 1000 }));
  };

  const unlock = (): void => {
    if (context.state === 'suspended') {
      context.resume().catch(() => undefined);
    }
  };

  const isUnlocked = (): boolean => context.state === 'running';

  const subscribeUnlock = (onChange: (isUnlocked: boolean) => void): (() => void) => {
    const handleChange = (): void => onChange(isUnlocked());

    context.addEventListener('statechange', handleChange);

    return (): void => context.removeEventListener('statechange', handleChange);
  };

  return {
    play,
    playClicks,
    stopClicks,
    stopSound: stop,
    stopAll: () => stop(),
    unlock,
    isUnlocked,
    subscribeUnlock,
  };
};
