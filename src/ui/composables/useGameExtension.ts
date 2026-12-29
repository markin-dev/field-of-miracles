import { computed, nextTick, ref, watch, type Ref } from 'vue';
import { getNewQuestions } from '@/game/questions/getNewQuestions';
import { getRemainingQuestionIndexes } from '@/game/questions/getRemainingQuestionIndexes';
import type { GameAction, GameState, Question } from '@/game/types';
import { createRoundRandom } from '@/ui/shared/createRoundRandom';
import type { ConfirmRequest } from './useConfirm';

type Params = {
  state: GameState;
  dispatch: (action: GameAction) => void;
  ask: (request: ConfirmRequest) => Promise<boolean>;
};

type UseGameExtension = {
  questions: Ref<Question[]>;
  count: Ref<number>;
  additionalRounds: Ref<number>;
  isReading: Ref<boolean>;
  notice: Ref<string>;
  setReading: (reading: boolean) => void;
  append: (incoming: Question[]) => Promise<void>;
  extend: () => Promise<void>;
};

export const useGameExtension = (props: Params): UseGameExtension => {
  const questions = computed(() =>
    getRemainingQuestionIndexes(props.state).map((index) => props.state.questionSet.questions[index]),
  );

  const count = computed(() => questions.value.length);
  const additionalRounds = ref(1);
  const isReading = ref(false);
  const notice = ref('');

  watch(count, (available) => {
    additionalRounds.value = Math.max(1, Math.min(available, additionalRounds.value));
  });

  watch(() => props.state.questionSet, () => {
    notice.value = '';
  });

  const setReading = (reading: boolean): void => {
    isReading.value = reading;
    notice.value = '';
  };

  const append = async (incoming: Question[]): Promise<void> => {
    const added = getNewQuestions({ existing: props.state.questionSet.questions, incoming }).length;

    if (added > 0) {
      props.dispatch({ type: 'appendQuestions', questions: incoming });
      await nextTick();
    }

    notice.value = `Добавлено: ${added}. Пропущено повторов: ${incoming.length - added}.`;
  };

  const extend = async (): Promise<void> => {
    const state = props.state;

    if (isReading.value || count.value === 0) {
      return;
    }

    if (state.revealedPlaceCount > 0) {
      const isConfirmed = await props.ask({
        message: 'Продолжить игру? Уже открытые места скроются. После дополнительных раундов их нужно будет объявить заново.',
        confirmLabel: 'Да, продолжить',
      });

      if (!isConfirmed || state !== props.state) {
        return;
      }
    }

    props.dispatch({ type: 'extendGame', additionalRounds: additionalRounds.value, random: createRoundRandom() });
  };

  return { questions, count, additionalRounds, isReading, notice, setReading, append, extend };
};
