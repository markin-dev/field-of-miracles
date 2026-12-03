// Звуки табло (спека 009, FR-2). Треск барабана — отдельно: это серия щелчков, а не один звук
export type SoundName = 'bankrupt' | 'miss' | 'magic' | 'whoosh' | 'jingle' | 'place' | 'winner';

export type SoundFileName = SoundName | 'bell' | 'click';
export type PreviewSound = SoundName | 'bell' | 'crackle';

export type SoundFile = {
  name: SoundFileName;
  volume: number;
  startOffsetS?: number;
};

export type SoundSample = {
  buffer: AudioBuffer;
  startOffsetS: number;
};

export type SoundCue =
  // step — номер звона в серии: чем больше, тем выше
  | { name: 'bell'; delayMs: number; step: number }
  | { name: SoundName; delayMs: number };

export type SoundPlayer = {
  play: (cues: SoundCue[]) => void;
  // Треск: щелчки в заданные моменты от «сейчас»; новый треск заменяет прежний
  playClicks: (timesMs: number[]) => void;
  stopClicks: () => void;
  stopSound: (name: SoundName) => void;
  // Гасит всё звучащее и запланированное
  stopAll: () => void;
  // Только из обработчика жеста: браузер разрешает звук окну лишь после клика или клавиши в нём
  unlock: () => void;
  isUnlocked: () => boolean;
  subscribeUnlock: (onChange: (isUnlocked: boolean) => void) => () => void;
};
