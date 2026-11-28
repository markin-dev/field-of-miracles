export const enterFullscreen = async (element: HTMLElement): Promise<void> => {
  if (document.fullscreenElement !== null) {
    return;
  }

  try {
    await element.requestFullscreen();
  } catch {
    // Браузер может отказать (нет действия пользователя) — табло просто остаётся в окне
  }
};
