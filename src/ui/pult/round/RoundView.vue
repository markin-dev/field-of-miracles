<template>
  <div v-if="round !== null && question !== null" class="round-view">
    <section class="round-view__block">
      <p class="round-view__round">Раунд {{ state.currentRound }} из {{ state.roundCount }}</p>
      <p class="round-view__question">{{ question.text }}</p>

      <div class="round-view__answer">
        <p class="round-view__answer-prompt">Наведите мышь, чтобы увидеть ответ</p>

        <WordCells
          class="round-view__word"
          :words="words"
          :cell-size="48"
          is-answer-visible
          is-numbered
          :is-selectable="canOpenCell"
          @select="(cellNumber) => dispatch({ type: 'openCell', cellNumber })"
        />
      </div>
    </section>

    <section class="round-view__block">
      <ul class="round-view__teams">
        <li
          v-for="team in shownState.teams"
          :key="team.id"
          class="round-view__team"
          :class="{
            'round-view__team--current': !isRoundOver && team.id === shownRound?.currentTeamId,
            'round-view__team--eliminated': shownRound?.eliminatedTeamIds.includes(team.id),
          }"
        >
          {{ team.name }}
          <span class="round-view__score">
            {{ shownState.scores[team.id]?.total ?? 0 }}
            <template v-if="(shownState.scores[team.id]?.round ?? 0) > 0">(+{{ shownState.scores[team.id]?.round }})</template>
          </span>
        </li>
      </ul>
    </section>

    <section v-if="isRoundOver" class="round-view__block">
      <p class="round-view__outcome">{{ outcomeText }}</p>

      <PultButton v-if="isLastRound" icon="flag" variant="primary" size="lg" block @click="dispatch({ type: 'finishGame' })">
        Завершить игру
      </PultButton>

      <PultButton
        v-else
        icon="next"
        variant="primary"
        size="lg"
        block
        @click="dispatch({ type: 'nextRound', random: createRoundRandom() })"
      >
        Следующий раунд
      </PultButton>
    </section>

    <section v-else class="round-view__block">
      <p class="round-view__hint" :class="{ 'round-view__hint--spinning': isSpinning }">
        {{ isSpinning ? 'Барабан крутится…' : turnHint }}
      </p>

      <div class="round-view__wheel">
        <PultButton icon="spin" variant="primary" size="lg" :disabled="!canSpin" @click="spinWheel">
          Крутить барабан
        </PultButton>
        <p v-if="!isSpinning && sectorLabel !== ''" class="round-view__sector">Выпало: {{ sectorLabel }}</p>
      </div>

      <!-- Приз: выбор команды (спека 006, FR-2, FR-10) -->
      <div v-if="canChoosePrize" class="round-view__choice">
        <PultButton icon="gift" variant="primary" size="lg" @click="dispatch({ type: 'takePrize' })">
          Забрать приз
        </PultButton>

        <PultButton icon="letter" size="lg" @click="dispatch({ type: 'declinePrize' })">
          Отказаться — буква за {{ GAME_CONFIG.prizeLetterValue }}
        </PultButton>
      </div>

      <!-- Снежок: в кого бросаем (спека 006, FR-7, FR-10) -->
      <div v-if="canThrowSnowball" class="round-view__choice">
        <PultButton
          v-for="team in snowballTargets"
          :key="team.id"
          icon="snowflake"
          size="lg"
          data-test="snowball-target"
          @click="dispatch({ type: 'throwSnowball', targetTeamId: team.id })"
        >
          «{{ team.name }}» — {{ state.scores[team.id]?.round ?? 0 }}
        </PultButton>
      </div>

      <PultAlphabet :named-letters="round.namedLetters" :is-disabled="!canNameLetter" @letter="nameLetter" />

      <div class="round-view__actions">
        <PultButton icon="pass" variant="action" :disabled="isSpinning" @click="passTurn">Передать ход</PultButton>

        <template v-if="isGuessing && canGuess">
          <PultButton icon="check" variant="success" @click="guessWord(true)">Угадали</PultButton>
          <PultButton icon="close" variant="danger" @click="guessWord(false)">Не угадали</PultButton>
          <PultButton icon="undo" variant="action" @click="isGuessing = false">Отмена</PultButton>
        </template>

        <PultButton v-else icon="message" variant="action" :disabled="!canGuess" @click="isGuessing = true">
          Слово целиком
        </PultButton>
      </div>

      <PultButton class="round-view__reveal" icon="unlock" variant="danger-outline" size="sm" @click="revealWord">
        Открыть слово и закончить раунд
      </PultButton>
    </section>

    <NewGameButton :dispatch="dispatch" :ask="ask" />
  </div>
</template>

<script setup lang="ts">
import { getSnowballTargets } from '@/game/round/getSnowballTargets';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { GAME_CONFIG } from '@/game/config';
import { countLetterCells } from '@/game/round/countLetterCells';
import { pickIndex } from '@/game/round/pickIndex';
import { getWordCells } from '@/game/round/getWordCells';
import type { GameAction, GameState } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import { useLetterKeys } from '@/ui/composables/useLetterKeys';
import { useRevealedState } from '@/ui/composables/useRevealedState';
import { useSpaceKey } from '@/ui/composables/useSpaceKey';
import { useWheelSpin } from '@/ui/composables/useWheelSpin';
import NewGameButton from '@/ui/pult/NewGameButton.vue';
import PultButton from '@/ui/pult/PultButton.vue';
import { createRoundRandom } from '@/ui/shared/createRoundRandom';
import { createSpinRandom } from '@/ui/shared/createSpinRandom';
import { getTurnHint } from '@/ui/shared/getTurnHint';
import { getSpinLabel } from '@/ui/shared/sectorView';
import WordCells from '@/ui/shared/WordCells.vue';
import PultAlphabet from './PultAlphabet.vue';

const props = withDefaults(
  defineProps<{
    state: GameState;
    dispatch: (action: GameAction) => void;
    ask: (request: ConfirmRequest) => Promise<boolean>;
    isKeyboardPaused?: boolean;
    // Ускорение барабана админской панели — то же, что на табло (спека 007, FR-6)
    wheelSpeed?: number;
  }>(),
  {
    isKeyboardPaused: false,
    wheelSpeed: 1,
  },
);

const isGuessing = ref(false);

// Действия — по настоящему состоянию; очки и подсказка до остановки барабана — как до вращения (спека 005, FR-18)
const round = computed(() => props.state.round);
const wheel = useWheelSpin({ getSpin: () => round.value?.lastSpin ?? null, getSpeed: () => props.wheelSpeed });
const isSpinning = computed(() => wheel.phase.value === 'spinning');
const revealed = useRevealedState({ getState: () => props.state, isSpinning: () => isSpinning.value });
const shownState = revealed.revealedState;
const shownRound = computed(() => shownState.value.round);

const isRoundOver = computed(() => round.value !== null && round.value.outcome !== null);
const isLastRound = computed(() => props.state.currentRound >= props.state.roundCount);
const turnPhase = computed(() => round.value?.phase ?? 'spin');
const isWaiting = computed(() => !isRoundOver.value && !isSpinning.value);
const canSpin = computed(() => isWaiting.value && turnPhase.value === 'spin');
const canNameLetter = computed(() => isWaiting.value && turnPhase.value === 'letter');
const canOpenCell = computed(() => isWaiting.value && turnPhase.value === 'cell');
const canChoosePrize = computed(() => isWaiting.value && turnPhase.value === 'prize');
const canThrowSnowball = computed(() => isWaiting.value && turnPhase.value === 'snowball');

// Слово — только после вращения, вместо буквы или номера клетки (спека 005, FR-4; спека 006, FR-2)
const canGuess = computed(() => isWaiting.value && (turnPhase.value === 'letter' || turnPhase.value === 'cell'));

const snowballTargets = computed(() => getSnowballTargets(props.state));

const turnHint = computed(() => getTurnHint(shownState.value));
const sectorLabel = computed(() => getSpinLabel(round.value?.lastSpin ?? null));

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

  return `Отгадала команда «${winner?.name ?? ''}» (бонус +${GAME_CONFIG.wordBonus})`;
});

const spinWheel = (): void => {
  if (canSpin.value) {
    props.dispatch({ type: 'spinWheel', random: createSpinRandom() });
  }
};

const nameLetter = (letter: string): void => {
  isGuessing.value = false;

  if (round.value?.namedLetters.includes(letter) || !question.value) {
    return;
  }

  if (countLetterCells({ answer: question.value.answer, letter }) === 0) {
    const wrongLetterMessageIndex = pickIndex({ roll: Math.random(), length: GAME_CONFIG.wrongLetterMessages.length });
    props.dispatch({ type: 'nameLetter', letter, wrongLetterMessageIndex });

    return;
  }

  props.dispatch({ type: 'nameLetter', letter });
};

const passTurn = (): void => {
  isGuessing.value = false;
  props.dispatch({ type: 'passTurn' });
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
  isPaused: () => props.isKeyboardPaused || !canNameLetter.value,
});

const spaceKey = useSpaceKey({
  onSpace: spinWheel,
  isPaused: () => props.isKeyboardPaused || !canSpin.value,
});

onMounted(() => {
  wheel.init();
  revealed.init();
  letterKeys.init();
  spaceKey.init();
});

onBeforeUnmount(() => {
  wheel.destroy();
  revealed.destroy();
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
  background: var(--night-700);
  border: 1px solid var(--night-500);
  border-radius: 16px;
}

.round-view__round {
  margin: 0;
  font-size: 16px;
  color: var(--text-muted);
}

.round-view__question {
  margin: 8px 0 0;
  font-size: 22px;
  line-height: 1.35;
  white-space: pre-line;
}

.round-view__answer {
  position: relative;
  display: grid;
  place-items: center;
  block-size: 124px;
  margin-top: 16px;
  overflow: hidden;
  background: var(--night-800);
  border: 1px solid var(--night-500);
  border-radius: 12px;
}

.round-view__answer-prompt {
  margin: 0;
  padding: 12px;
  color: var(--text-muted);
  font-size: 16px;
  text-align: center;
}

.round-view__word {
  position: absolute;
  inset: 0;
  align-content: safe center;
  justify-content: flex-start;
  padding: 8px 12px;
  overflow: auto;
  visibility: hidden;
}

@media (hover: hover) {
  .round-view__answer:hover .round-view__answer-prompt {
    visibility: hidden;
  }

  .round-view__answer:hover .round-view__word {
    visibility: visible;
  }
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
  background: var(--night-600);
  border: 2px solid transparent;
  border-radius: 10px;
}

.round-view__team--current {
  color: #1a1200;
  font-weight: 700;
  background: var(--gold);
}

.round-view__team--eliminated {
  color: #5a6a94;
  text-decoration: line-through;
}

.round-view__outcome {
  margin: 0 0 16px;
  font-size: 24px;
  font-weight: 700;
  color: var(--gold);
}

.round-view__hint {
  margin: 0 0 16px;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.3;
}

.round-view__hint--spinning {
  color: var(--text-muted);
}

.round-view__score {
  margin-left: 8px;
  font-weight: 400;
  opacity: 0.85;
}

.round-view__wheel {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 16px;
}

.round-view__sector {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
  color: var(--gold);
}

.round-view__choice {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.round-view__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}

.round-view__reveal {
  margin-top: 16px;
}
</style>
