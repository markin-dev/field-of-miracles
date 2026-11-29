// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getWordCells } from '@/game/round/getWordCells';
import WordCells from './WordCells.vue';

// «ЁЛКА» с названной Л: открыта вторая клетка
const FAKE_WORDS = getWordCells({ answer: 'ЁЛКА', namedLetters: ['Л'], isRevealed: false });

type WrapperProps = {
  isAnswerVisible?: boolean;
  isNumbered?: boolean;
  isSelectable?: boolean;
  flipDelays?: Record<number, number>;
};

const createWrapper = (props: WrapperProps): ReturnType<typeof mount> =>
  mount(WordCells, {
    props: { words: FAKE_WORDS, cellSize: 90, ...props },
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

  it('Should show numbers of closed cells on board during plus', () => {
    const wrapper = createWrapper({ isNumbered: true });

    expect(getCellTexts(wrapper)).toEqual(['1', 'Л', '3', '4']);
  });

  it('Should emit number of clicked closed cell', async () => {
    const wrapper = createWrapper({ isAnswerVisible: true, isSelectable: true });

    await wrapper.findAll('[data-test="word-cell"]')[2].trigger('click');

    expect(wrapper.emitted('select')).toEqual([[3]]);
  });

  it('Should ignore click on open cell', async () => {
    const wrapper = createWrapper({ isAnswerVisible: true, isSelectable: true });

    await wrapper.findAll('[data-test="word-cell"]')[1].trigger('click');

    expect(wrapper.emitted('select')).toBeUndefined();
  });

  describe('flip', () => {
    it('Should flip open cell with a delay', () => {
      const wrapper = createWrapper({ flipDelays: { 2: 150 } });

      expect(wrapper.findAll('[data-test="word-cell"]')[1].attributes('style')).toContain('animation-delay: 150ms');
    });

    it('Should mark only open cells with delays for flipping', () => {
      const wrapper = createWrapper({ flipDelays: { 1: 0, 2: 150 } });

      const flipping = wrapper
        .findAll('[data-test="word-cell"]')
        .map((cell) => cell.classes().includes('word-cells__cell--flip'));

      expect(flipping).toEqual([false, true, false, false]);
    });
  });
});
