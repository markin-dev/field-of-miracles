// Мажорная пентатоника: соседние звуки сочетаются, даже когда несколько клеток ещё звонят.
const PENTATONIC = [0, 2, 4, 7, 9];

export const getBellPlaybackRate = (step: number): number => {
  const octave = Math.floor(step / PENTATONIC.length);
  const semitones = (PENTATONIC[step % PENTATONIC.length] ?? 0) + octave * 12;

  return 2 ** (semitones / 12);
};
