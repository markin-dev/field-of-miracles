<template>
  <div v-if="round !== null && question !== null" class="round-view">
    <section class="round-view__block">
      <p class="round-view__round">Раунд {{ state.currentRound }} из {{ state.roundCount }}</p>
      <p class="round-view__question">{{ question.text }}</p>

      <p class="round-view__answer">
        Ответ: <strong class="round-view__answer-text">{{ question.answer }}</strong>
      </p>

      <WordCells class="round-view__word" :words="words" :cell-size="48" is-answer-visible is-numbered />
    </section>

    <section class="round-view__block">
      <ul class="round-view__teams">
        <li
          v-for="team in state.teams"
          :key="team.id"
          class="round-view__team"
          :class="{
            'round-view__team--current': !isRoundOver && team.id === round.currentTeamId,
            'round-view__team--eliminated': round.eliminatedTeamIds.includes(team.id),
          }"
        >
          {{ team.name }}
        </li>
      </ul>
    </section>

    <section v-if="isRoundOver" class="round-view__block">
      <p class="round-view__outcome">{{ outcomeText }}</p>

      <button v-if="isLastRound" class="round-view__primary" type="button" @click="dispatch({ type: 'finishGame' })">
        Завершить игру
      </button>

      <button
        v-else
        class="round-view__primary"
        type="button"
        @click="dispatch({ type: 'nextRound', random: createRoundRandom() })"
      >
        Следующий раунд
      </button>
    </section>

    <section v-else class="round-view__block">
      <div class="round-view__wheel">
        <button class="round-view__spin" type="button" :disabled="isSpinning" @click="spinWheel">Крутить барабан</button>

        <p v-if="isSpinning" class="round-view__sector round-view__sector--spinning">Барабан крутится…</p>
        <p v-else-if="sectorLabel !== ''" class="round-view__sector">Выпало: {{ sectorLabel }}</p>
      </div>

      <PultAlphabet :named-letters="round.namedLetters" @letter="nameLetter" />

      <div class="round-view__actions">
        <button class="round-view__action" type="button" @click="dispatch({ type: 'passTurn' })">Передать ход</button>

        <template v-if="isGuessing">
          <button class="round-view__action round-view__action--yes" type="button" @click="guessWord(true)">Угадали</button>
          <button class="round-view__action round-view__action--no" type="button" @click="guessWord(false)">Не угадали</button>
          <button class="round-view__action" type="button" @click="isGuessing = false">Отмена</button>
        </template>

        <button v-else class="round-view__action" type="button" @click="isGuessing = true">Слово целиком</button>
      </div>

      <button class="round-view__reveal" type="button" @click="revealWord">Открыть слово и закончить раунд</button>
    </section>

    <NewGameButton :dispatch="dispatch" :ask="ask" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { getWordCells } from '@/game/round/getWordCells';
import type { GameAction, GameState } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import { useLetterKeys } from '@/ui/composables/useLetterKeys';
import { useSpaceKey } from '@/ui/composables/useSpaceKey';
import { useWheelSpin } from '@/ui/composables/useWheelSpin';
import NewGameButton from '@/ui/pult/NewGameButton.vue';
import { createRoundRandom } from '@/ui/shared/createRoundRandom';
import { createSpinRandom } from '@/ui/shared/createSpinRandom';
import { getSpinLabel } from '@/ui/shared/sectorView';
import WordCells from '@/ui/shared/WordCells.vue';
import PultAlphabet from './PultAlphabet.vue';

const props = withDefaults(
  defineProps<{
    state: GameState;
    dispatch: (action: GameAction) => void;
    ask: (request: ConfirmRequest) => Promise<boolean>;
    isKeyboardPaused?: boolean;
  }>(),
  {
    isKeyboardPaused: false,
  },
);

const isGuessing = ref(false);
const round = computed(() => props.state.round);
const isRoundOver = computed(() => round.value !== null && round.value.outcome !== null);
const isLastRound = computed(() => props.state.currentRound >= props.state.roundCount);

const question = computed(() =>
  round.value === null ? null : props.state.questionSet.questions[round.value.questionIndex] ?? null,
);

const words = computed(() =>
  round.value === null || question.value === null
    ? []
    : getWordCells({ answer: question.value.answer, namedLetters: round.value.namedLetters, isRevealed: isRoundOver.value }),
);

const outcomeText = computed(() => {
  const outcome = round.value?.outcome;

  if (outcome?.kind !== 'won') {
    return 'Слово никто не отгадал';
  }

  const winner = props.state.teams.find(({ id }) => id === outcome.teamId);

  return `Отгадала команда «${winner?.name ?? ''}»`;
});

const wheel = useWheelSpin({ getSpin: () => round.value?.lastSpin ?? null });
const isSpinning = computed(() => wheel.phase.value === 'spinning');

// Сектор показывается после остановки — одновременно с табло
const sectorLabel = computed(() => getSpinLabel(round.value?.lastSpin ?? null));

const spinWheel = (): void => {
  if (!isSpinning.value && !isRoundOver.value) {
    props.dispatch({ type: 'spinWheel', random: createSpinRandom() });
  }
};

const nameLetter = (letter: string): void => {
  isGuessing.value = false;
  props.dispatch({ type: 'nameLetter', letter });
};

const guessWord = (isCorrect: boolean): void => {
  isGuessing.value = false;
  props.dispatch({ type: 'guessWord', isCorrect });
};

const revealWord = async (): Promise<void> => {
  const isConfirmed = await props.ask({
    message: 'Открыть слово и закончить раунд без победителя?',
    confirmLabel: 'Да, открыть слово',
  });

  if (isConfirmed) {
    props.dispatch({ type: 'revealWord' });
  }
};

const letterKeys = useLetterKeys({
  onLetter: nameLetter,
  isPaused: () => props.isKeyboardPaused || isRoundOver.value,
});

const spaceKey = useSpaceKey({
  onSpace: spinWheel,
  isPaused: () => props.isKeyboardPaused || isRoundOver.value || isSpinning.value,
});

onMounted(() => {
  wheel.init();
  letterKeys.init();
  spaceKey.init();
});

onBeforeUnmount(() => {
  wheel.destroy();
  letterKeys.destroy();
  spaceKey.destroy();
});
</script>

<style scoped>
.round-view {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  max-width: 1000px;
}

.round-view__block {
  align-self: stretch;
  padding: 20px 24px;
  background: #121f42;
  border: 1px solid #22356b;
  border-radius: 16px;
}

.round-view__round {
  margin: 0;
  font-size: 16px;
  color: #8fa3d6;
}

.round-view__question {
  margin: 8px 0 0;
  font-size: 22px;
  line-height: 1.35;
  white-space: pre-line;
}

.round-view__answer {
  margin: 12px 0 0;
  font-size: 18px;
}

.round-view__answer-text {
  color: #ffd75e;
  letter-spacing: 1px;
}

.round-view__word {
  margin-top: 16px;
  justify-content: flex-start;
}

.round-view__teams {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.round-view__team {
  padding: 8px 14px;
  font-size: 18px;
  background: #1a2a55;
  border: 2px solid transparent;
  border-radius: 10px;
}

.round-view__team--current {
  color: #1a1200;
  font-weight: 700;
  background: #ffd75e;
}

.round-view__team--eliminated {
  color: #5a6a94;
  text-decoration: line-through;
}

.round-view__outcome {
  margin: 0 0 16px;
  font-size: 24px;
  font-weight: 700;
  color: #ffd75e;
}

.round-view__wheel {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 16px;
}

.round-view__spin {
  padding: 14px 24px;
  font: inherit;
  font-size: 20px;
  font-weight: 700;
  color: #1a1200;
  cursor: pointer;
  background: #ffd75e;
  border: none;
  border-radius: 12px;
}

.round-view__spin:disabled {
  cursor: default;
  opacity: 0.4;
}

.round-view__sector {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
  color: #ffd75e;
}

.round-view__sector--spinning {
  color: #8fa3d6;
}

.round-view__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}

.round-view__action,
.round-view__primary,
.round-view__reveal {
  padding: 12px 18px;
  font: inherit;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  border-radius: 10px;
}

.round-view__action {
  color: #f4f6fb;
  background: #2c4280;
}

.round-view__action--yes {
  background: #2f8f4e;
}

.round-view__action--no {
  background: #c8323c;
}

.round-view__primary {
  width: 100%;
  font-size: 22px;
  color: #1a1200;
  background: #ffd75e;
}

.round-view__reveal {
  margin-top: 16px;
  font-size: 15px;
  font-weight: 400;
  color: #ffb3b8;
  background: transparent;
  border: 1px solid #5a2a3a;
}
</style>
