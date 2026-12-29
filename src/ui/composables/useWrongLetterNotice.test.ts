import { nextTick, shallowRef, type ShallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAME_CONFIG } from '@/game/config';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundState } from '@/game/types';
import type { WrongLetterPreview } from './useDebugSettings';
import { WRONG_LETTER_NOTICE_DURATION_MS, useWrongLetterNotice } from './useWrongLetterNotice';

const FAKE_ROUND: RoundState = {
  questionIndex: 0,
  currentTeamId: 'team-1',
  eliminatedTeamIds: [],
  namedLetters: ['Ш'],
  outcome: null,
  lastSpin: null,
  phase: 'letter',
  prizeTeamIds: [],
  lastSnowball: null,
};

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  currentRound: 1,
  questionSet: { source: { kind: 'test' }, questions: [{ text: 'Загадка', answer: 'ШАРАДА' }] },
  round: FAKE_ROUND,
};

const withNamed = (namedLetters: string[]): GameState => ({ ...FAKE_STATE, round: { ...FAKE_ROUND, namedLetters } });

const WRONG_STATE = withNamed(['Ш', 'Б']);
const SECOND_WRONG_STATE = withNamed(['Ш', 'Б', 'В']);
const CORRECT_STATE = withNamed(['Ш', 'А']);

const initNotice = (initial: GameState = FAKE_STATE): { state: ShallowRef<GameState> } & ReturnType<typeof useWrongLetterNotice> => {
  const state = shallowRef(initial);
  const notice = useWrongLetterNotice({ getState: () => state.value });

  notice.init();

  return { state, ...notice };
};

const setState = async (state: ShallowRef<GameState>, next: GameState): Promise<void> => {
  state.value = next;
  await nextTick();
};

type PreviewFixture = ReturnType<typeof useWrongLetterNotice> & {
  state: ShallowRef<GameState>;
  preview: ShallowRef<WrongLetterPreview>;
};

const initPreview = (initial: GameState = FAKE_STATE): PreviewFixture => {
  const state = shallowRef(initial);
  const preview = shallowRef({ id: 1, index: 0 });
  const notice = useWrongLetterNotice({ getState: () => state.value, getPreview: () => preview.value });

  notice.init();

  return { ...notice, preview, state };
};

vi.useFakeTimers();

afterEach(() => vi.clearAllMocks());

describe('useWrongLetterNotice', () => {
  describe('message', () => {
    it.each([
      [0, 0],
      [1, 1],
      [-1, 0],
      [99, 0],
    ] satisfies [number, number][])('Should select the configured message for index %s', async (index, expected) => {
      const { state, message } = initNotice();

      await setState(state, {
        ...FAKE_STATE,
        round: { ...FAKE_ROUND, namedLetters: ['Ш', 'Б'], wrongLetterMessageIndex: index },
      });

      expect(message.value).toBe(GAME_CONFIG.wrongLetterMessages[expected]);
    });

    it('Should replace the message on a new miss and keep it through other updates', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);

      await setState(state, {
        ...FAKE_STATE,
        round: { ...FAKE_ROUND, namedLetters: ['Ш', 'Б', 'В'], wrongLetterMessageIndex: 1 },
      });

      await setState(state, SECOND_WRONG_STATE);

      expect(message.value).toBe(GAME_CONFIG.wrongLetterMessages[1]);
    });

    it('Should stay hidden right after init even with wrong letter in state', () => {
      const { message } = initNotice(WRONG_STATE);

      expect(message.value).toBeNull();
    });

    it('Should show after wrong letter is named', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);

      expect(message.value).toBe(GAME_CONFIG.wrongLetterMessages[0]);
    });

    it('Should stay visible right before 5 seconds end', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);
      vi.advanceTimersByTime(WRONG_LETTER_NOTICE_DURATION_MS - 1);

      expect(message.value).toBe(GAME_CONFIG.wrongLetterMessages[0]);
    });

    it('Should hide after 5 seconds', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);
      vi.advanceTimersByTime(WRONG_LETTER_NOTICE_DURATION_MS);

      expect(message.value).toBeNull();
    });

    it('Should restart 5 seconds after another wrong letter', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);
      vi.advanceTimersByTime(4000);
      await setState(state, SECOND_WRONG_STATE);
      vi.advanceTimersByTime(WRONG_LETTER_NOTICE_DURATION_MS - 1);

      expect(message.value).toBe(GAME_CONFIG.wrongLetterMessages[0]);
    });

    it('Should hide 5 seconds after another wrong letter', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);
      vi.advanceTimersByTime(4000);
      await setState(state, SECOND_WRONG_STATE);
      vi.advanceTimersByTime(WRONG_LETTER_NOTICE_DURATION_MS);

      expect(message.value).toBeNull();
    });

    it('Should stay visible when turn passes while notice is shown', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);
      await setState(state, { ...WRONG_STATE, round: { ...FAKE_ROUND, namedLetters: ['Ш', 'Б'], currentTeamId: 'team-2' } });

      expect(message.value).toBe(GAME_CONFIG.wrongLetterMessages[0]);
    });

    it('Should stay hidden when correct letter is named', async () => {
      const { state, message } = initNotice();

      await setState(state, CORRECT_STATE);

      expect(message.value).toBeNull();
    });

    it('Should hide immediately when wrong letter is undone', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);
      await setState(state, FAKE_STATE);

      expect(message.value).toBeNull();
    });

    it('Should hide immediately when new round starts', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);
      await setState(state, {
        ...FAKE_STATE,
        currentRound: 2,
        round: { ...FAKE_ROUND, questionIndex: 1, namedLetters: [] },
      });

      expect(message.value).toBeNull();
    });

    it('Should hide immediately when game returns to setup', async () => {
      const { state, message } = initNotice();

      await setState(state, WRONG_STATE);
      await setState(state, { ...FAKE_STATE, stage: 'setup', round: null });

      expect(message.value).toBeNull();
    });
  });

  describe('preview', () => {
    it('Should ignore a saved preview and unrelated debug changes', async () => {
      const { preview, message } = initPreview();

      preview.value = { ...preview.value };
      await nextTick();

      expect(message.value).toBeNull();
    });

    it('Should restart the timer for the same preview before the game starts', async () => {
      const { preview, message } = initPreview(createInitialState());

      preview.value = { id: 2, index: 1 };
      await nextTick();
      vi.advanceTimersByTime(4000);
      preview.value = { id: 3, index: 1 };
      await nextTick();
      vi.advanceTimersByTime(4999);

      expect(message.value).toBe(GAME_CONFIG.wrongLetterMessages[1]);
    });

    it('Should replace a preview with a real miss', async () => {
      const { preview, message, state } = initPreview();

      preview.value = { id: 2, index: 1 };
      await nextTick();
      await setState(state, WRONG_STATE);

      expect(message.value).toBe(GAME_CONFIG.wrongLetterMessages[0]);
    });

    it.each([true, false])('Should hide immediately on spin with preview=%s', async (isPreview) => {
      const { preview, state, message, isWheelEntryInstant } = initPreview();

      if (isPreview) {
        preview.value = { id: 2, index: 1 };
        await nextTick();
      } else {
        await setState(state, WRONG_STATE);
      }

      await setState(state, { ...state.value, spinCount: 1 });

      expect([message.value, isWheelEntryInstant.value]).toEqual([null, true]);
    });

    it('Should restore the regular entry for the next spin without a notice', async () => {
      const { state, isWheelEntryInstant } = initNotice();

      await setState(state, WRONG_STATE);
      await setState(state, { ...WRONG_STATE, spinCount: 1 });
      await setState(state, { ...WRONG_STATE, spinCount: 2 });

      expect(isWheelEntryInstant.value).toBe(false);
    });

    it('Should ignore previews after destroy', async () => {
      const { preview, message, destroy } = initPreview();

      destroy();
      preview.value = { id: 2, index: 1 };
      await nextTick();

      expect(message.value).toBeNull();
    });
  });

  describe('destroy', () => {
    it('Should hide notice on destroy', async () => {
      const { state, message, destroy } = initNotice();

      await setState(state, WRONG_STATE);
      destroy();

      expect(message.value).toBeNull();
    });

    it('Should ignore state changes after destroy', async () => {
      const { state, message, destroy } = initNotice();

      destroy();
      await setState(state, WRONG_STATE);

      expect(message.value).toBeNull();
    });
  });
});
