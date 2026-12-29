import { ref, watch, type Ref } from 'vue';
import { GAME_CONFIG } from '@/game/config';
import type { GameState } from '@/game/types';
import { isWrongLetterJustNamed } from '@/ui/board/isWrongLetterJustNamed';
import type { WrongLetterPreview } from './useDebugSettings';

export const WRONG_LETTER_NOTICE_DURATION_MS = 5000;

type UseWrongLetterNotice = {
  message: Ref<string | null>;
  isWheelEntryInstant: Ref<boolean>;
  init: () => void;
  destroy: () => void;
};

type UseWrongLetterNoticeParams = {
  getState: () => GameState;
  getPreview?: () => WrongLetterPreview | undefined;
};

// Надпись — эффект табло, а не правило игры: таймер и показ живут здесь (спека 013, plan.md)
export const useWrongLetterNotice = ({
  getState,
  getPreview,
}: UseWrongLetterNoticeParams): UseWrongLetterNotice => {
  const message = ref<string | null>(null);
  const isWheelEntryInstant = ref(false);

  const tracker: {
    stopWatch: (() => void) | null;
    stopPreview: (() => void) | null;
    timerId: ReturnType<typeof setTimeout> | null;
  } = {
    stopWatch: null,
    stopPreview: null,
    timerId: null,
  };

  const hide = (): void => {
    message.value = null;

    if (tracker.timerId !== null) {
      clearTimeout(tracker.timerId);
      tracker.timerId = null;
    }
  };

  const show = (index = 0): void => {
    const messages = GAME_CONFIG.wrongLetterMessages;

    hide();
    message.value = Number.isInteger(index) ? messages[index] ?? messages[0] : messages[0];
    tracker.timerId = setTimeout(() => {
      message.value = null;
      tracker.timerId = null;
    }, WRONG_LETTER_NOTICE_DURATION_MS);
  };

  const isSameRound = (previous: GameState, next: GameState): boolean =>
    previous.round !== null &&
    next.round !== null &&
    previous.currentRound === next.currentRound &&
    previous.round.questionIndex === next.round.questionIndex;

  const isUndoOfLetter = (previous: GameState, next: GameState): boolean =>
    previous.round !== null && next.round !== null && next.round.namedLetters.length < previous.round.namedLetters.length;

  const handleChange = (next: GameState, previous: GameState): void => {
    if (next.spinCount > previous.spinCount) {
      isWheelEntryInstant.value = message.value !== null;
      hide();

      return;
    }

    if (isWrongLetterJustNamed({ previous, next })) {
      show(next.round?.wrongLetterMessageIndex);

      return;
    }

    if (next.stage === 'setup' || !isSameRound(previous, next) || isUndoOfLetter(previous, next)) {
      hide();
    }
  };

  const init = (): void => {
    tracker.stopWatch = watch(getState, handleChange);

    if (getPreview) {
      tracker.stopPreview = watch(getPreview, (next, previous) => {
        if (next && next.id !== previous?.id) {
          show(next.index);
        }
      });
    }
  };

  const destroy = (): void => {
    hide();
    tracker.stopWatch?.();
    tracker.stopWatch = null;
    tracker.stopPreview?.();
    tracker.stopPreview = null;
  };

  return { message, isWheelEntryInstant, init, destroy };
};
