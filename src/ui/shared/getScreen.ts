export type Screen = 'pult' | 'board';

export const BOARD_HASH = '#/board';

export const getScreen = (hash: string): Screen => (hash === BOARD_HASH ? 'board' : 'pult');
