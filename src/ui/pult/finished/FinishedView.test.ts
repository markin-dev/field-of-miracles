// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import { formatQuestionsFile } from '@/game/questions/formatQuestionsFile';
import { TEST_QUESTIONS } from '@/game/questions/testQuestions';
import type { GameState } from '@/game/types';
import FinishedView from './FinishedView.vue';

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'finished',
  teams: [{ id: 'a', name: 'А' }, { id: 'b', name: 'Б' }],
  scores: { a: { total: 100, round: 0 }, b: { total: 0, round: 0 } },
  currentRound: 3,
  roundCount: 3,
  playedQuestionIndexes: [0, 1, 2],
};

const createWrapper = (state: GameState = FAKE_STATE, isConfirmed = true) =>
  mount(FinishedView, { props: { state, dispatch: vi.fn(), ask: vi.fn().mockResolvedValue(isConfirmed) } });

const upload = async (wrapper: ReturnType<typeof createWrapper>, text: string): Promise<void> => {
  const input = wrapper.get('input[type="file"]');

  Object.defineProperty(input.element, 'files', { value: [new File([text], 'test.txt')] });
  await input.trigger('change');
  await flushPromises();
};

afterEach(() => vi.clearAllMocks());

describe('FinishedView', () => {
  describe('remaining questions', () => {
    it('Should hide the list initially', () => {
      expect(createWrapper().find('[data-test="question"]').exists()).toBe(false);
    });

    it('Should show only unplayed questions and answers', async () => {
      const wrapper = createWrapper();

      await wrapper.get('[data-test="toggle-questions"]').trigger('click');

      const rows = wrapper.findAll('[data-test="question"]').map((row) => row.text());

      expect(rows).toEqual(TEST_QUESTIONS.slice(3).map(({ text, answer }) => text + answer));
    });

    it('Should disable continuation with an empty pool', () => {
      const wrapper = createWrapper({ ...FAKE_STATE, playedQuestionIndexes: [0, 1, 2, 3, 4] });

      expect(wrapper.get('[data-test="extend"]').attributes('disabled')).toBeDefined();
    });
  });

  describe('upload', () => {
    it('Should show the number of additions and duplicates', async () => {
      const wrapper = createWrapper({
        ...FAKE_STATE,
        questionSet: { source: { kind: 'test' }, questions: TEST_QUESTIONS.slice(0, 4) },
      });

      const [played, , , remaining, added] = TEST_QUESTIONS;

      await upload(wrapper, formatQuestionsFile([played, remaining, added, added]));

      expect(wrapper.get('[role="status"]').text()).toBe('Добавлено: 1. Пропущено повторов: 3.');
    });

    it('Should report the invalid block', async () => {
      const wrapper = createWrapper();

      await upload(wrapper, formatQuestionsFile(TEST_QUESTIONS.slice(0, 1)) + '\n' + TEST_QUESTIONS[1].text);

      expect(wrapper.text()).toContain('Блок 2');
    });

    it('Should ignore a cancelled file selection', async () => {
      const wrapper = createWrapper();

      await wrapper.get('input').trigger('change');

      expect(wrapper.props('dispatch')).not.toHaveBeenCalled();
    });
  });

  describe('continuation', () => {
    it('Should show the total after increasing the number of additional rounds', async () => {
      const wrapper = createWrapper();

      await wrapper.get('[data-test="increase"]').trigger('click');

      expect(wrapper.text()).toContain('Всего за игру — 5');
    });

    it.each([[true, 1], [false, 0]] satisfies [boolean, number][])(
      'Should respect confirmation %s after revealing a place',
      async (isConfirmed, count) => {
        const wrapper = createWrapper({ ...FAKE_STATE, revealedPlaceCount: 1 }, isConfirmed);

        await wrapper.get('[data-test="extend"]').trigger('click');

        expect(wrapper.props('dispatch')).toHaveBeenCalledTimes(count);
      },
    );

    it('Should hide extension controls after a shared victory', () => {
      const wrapper = createWrapper({ ...FAKE_STATE, scores: {}, revealedPlaceCount: 1 });

      expect(wrapper.find('[data-test="extend"]').exists()).toBe(false);
    });
  });
});
