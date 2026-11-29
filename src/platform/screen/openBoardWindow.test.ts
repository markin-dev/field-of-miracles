// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openBoardWindow } from './openBoardWindow';

const BOARD_URL = 'http://localhost:3000/#/board';

// Настоящее окно happy-dom: window.open в тестах подменяется и всегда возвращает его
const createBoardWindow = (): Window => {
  const boardWindow = window.open('', '_blank');

  if (boardWindow === null) {
    throw new Error('happy-dom не открыл окно');
  }

  vi.spyOn(window, 'open').mockReturnValue(boardWindow);

  // Без заглушки happy-dom реально грузит адрес, и ошибка сети может прилететь после теста
  vi.spyOn(boardWindow.location, 'href', 'set').mockImplementation(() => undefined);

  return boardWindow;
};

afterEach(() => vi.clearAllMocks());

describe('openBoardWindow', () => {
  it('Should open window by name without url with valid params', () => {
    createBoardWindow();
    openBoardWindow(BOARD_URL);

    expect(window.open).toHaveBeenCalledWith('', 'board', 'popup,width=1280,height=720');
  });

  it('Should navigate new window to board url', () => {
    const boardWindow = createBoardWindow();
    const setHref = vi.spyOn(boardWindow.location, 'href', 'set');

    openBoardWindow(BOARD_URL);

    expect(setHref).toHaveBeenCalledWith(BOARD_URL);
  });

  it('Should not reload already opened board window', () => {
    const boardWindow = createBoardWindow();
    const setHref = vi.spyOn(boardWindow.location, 'href', 'set');

    vi.spyOn(boardWindow.location, 'href', 'get').mockReturnValue(BOARD_URL);
    openBoardWindow(BOARD_URL);

    expect(setHref).not.toHaveBeenCalled();
  });

  it('Should focus board window', () => {
    const boardWindow = createBoardWindow();
    const focus = vi.spyOn(boardWindow, 'focus');

    openBoardWindow(BOARD_URL);

    expect(focus).toHaveBeenCalled();
  });
});
