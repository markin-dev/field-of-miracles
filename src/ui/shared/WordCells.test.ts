// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getWordCells } from '@/game/round/getWordCells';
import WordCells from './WordCells.vue';

// «ЁЛКА» с названной Л: открыта вторая клетка
const FAKE_WORDS = getWordCells({ answer: 'ЁЛКА', namedLetters: ['Л'], isRevealed: false });

const createWrapper = ({ isAnswerVisible }: { isAnswerVisible: boolean }): ReturnType<typeof mount> =>
  mount(WordCells, {
    props: { words: FAKE_WORDS, cellSize: 90, isAnswerVisible },
  });

const getCellTexts = (wrapper: ReturnType<typeof mount>): string[] =>
  wrapper.findAll('[data-test="word-cell"]').map((cell) => cell.text());

afterEach(() => vi.clearAllMocks());

describe('WordCells', () => {
  it('Should show only open letters on board', () => {
    const wrapper = createWrapper({ isAnswerVisible: false });

    expect(getCellTexts(wrapper)).toEqual(['', 'Л', '', '']);
  });

  it('Should show all letters to host', () => {
    const wrapper = createWrapper({ isAnswerVisible: true });

    expect(getCellTexts(wrapper)).toEqual(['Ё', 'Л', 'К', 'А']);
  });
});
