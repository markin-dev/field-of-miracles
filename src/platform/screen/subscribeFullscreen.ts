// F11 не выставляет fullscreenElement, поэтому полноэкранный режим браузера проверяем отдельно
const isFullscreen = (): boolean =>
  document.fullscreenElement !== null || window.matchMedia('(display-mode: fullscreen)').matches;

export const subscribeFullscreen = (onChange: (isFullscreen: boolean) => void): (() => void) => {
  const handleChange = (): void => onChange(isFullscreen());

  document.addEventListener('fullscreenchange', handleChange);
  window.addEventListener('resize', handleChange);
  handleChange();

  return (): void => {
    document.removeEventListener('fullscreenchange', handleChange);
    window.removeEventListener('resize', handleChange);
  };
};
