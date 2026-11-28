const BOARD_WINDOW_NAME = 'board';

// popup — отдельное окно, а не вкладка: его можно перетащить на второй экран
const BOARD_WINDOW_FEATURES = 'popup,width=1280,height=720';

const BLANK_URL = 'about:blank';

export const openBoardWindow = (url: string): void => {
  // С пустым адресом браузер возвращает уже открытое окно с этим именем, не перезагружая его
  const boardWindow = window.open('', BOARD_WINDOW_NAME, BOARD_WINDOW_FEATURES);

  if (boardWindow === null) {
    return;
  }

  if (boardWindow.location.href === BLANK_URL) {
    boardWindow.location.href = url;
  }

  boardWindow.focus();
};
