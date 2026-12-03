import { SOUND_FILES } from './soundFiles';
import type { SoundFileName, SoundSample } from './types';

const TARGET_PEAK = 0.7;

const normalize = (buffer: AudioBuffer, volume: number): void => {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));

  const peak = channels.reduce(
    (max, channel) => channel.reduce((channelMax, sample) => Math.max(channelMax, Math.abs(sample)), max),
    0,
  );

  if (peak === 0) {
    return;
  }

  const gain = (TARGET_PEAK * volume) / peak;

  channels.forEach((channel) => {
    channel.forEach((sample, index) => {
      channel[index] = sample * gain;
    });
  });
};

// Загрузку начинаем до жеста на табло, чтобы первый звук был готов к началу игры.
export const loadSoundBuffers = (context: AudioContext): ReadonlyMap<SoundFileName, SoundSample> => {
  const buffers = new Map<SoundFileName, SoundSample>();

  SOUND_FILES.forEach(({ name, volume, startOffsetS = 0 }) => {
    fetch(`${import.meta.env.BASE_URL}sounds/${name}.mp3`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Не удалось загрузить звук ${name}`);
        }

        return response.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .then((buffer) => {
        normalize(buffer, volume);
        buffers.set(name, { buffer, startOffsetS });
      })
      .catch(() => undefined);
  });

  return buffers;
};
