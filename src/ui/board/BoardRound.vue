<template>
  <div v-if="round !== null && question !== null" class="board-round">
    <header class="board-round__header">
      <BoardTitle is-compact />
      <div class="board-round__status">
        <p class="board-round__number">Раунд {{ state.currentRound }} из {{ state.roundCount }}</p>
        <!-- Пока барабан крутится, сектор не подписан — иначе итог виден раньше остановки -->
        <p v-if="sectorLabel !== '' && phase === 'hidden'" class="board-round__sector">Сектор: {{ sectorLabel }}</p>
      </div>
    </header>

    <div class="board-round__message">
      <p v-if="isRoundOver" class="board-round__outcome">{{ outcomeText }}</p>
      <p v-else class="board-round__question">{{ question.text }}</p>
    </div>

    <div class="board-round__word">
      <WordCells :words="words" :cell-size="layout.cellSize" />
    </div>

    <BoardTeamStrip
      class="board-round__teams"
      :teams="state.teams"
      :current-team-id="isRoundOver ? '' : round.currentTeamId"
      :eliminated-team-ids="round.eliminatedTeamIds"
    />

    <BoardAlphabet :named-letters="round.namedLetters" />

    <BoardWheel
      :phase="phase"
      :rotation="rotation"
      :is-animated="isAnimated"
      :sector-index="round.lastSpin?.sectorIndex ?? -1"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { getWordCells } from '@/game/round/getWordCells';
import type { GameState } from '@/game/types';
import { useWheelSpin } from '@/ui/composables/useWheelSpin';
import { getSpinLabel } from '@/ui/shared/sectorView';
import WordCells from '@/ui/shared/WordCells.vue';
import BoardAlphabet from './BoardAlphabet.vue';
import BoardTeamStrip from './BoardTeamStrip.vue';
import BoardTitle from './BoardTitle.vue';
import BoardWheel from './BoardWheel.vue';
import { getWordLayout } from './getWordLayout';

// Зона слова в пикселях сцены — см. «Раскладка табло» в specs/003-word-board/plan.md
const WORD_AREA_WIDTH = 1880;
const WORD_AREA_HEIGHT = 380;
const MAX_CELL_SIZE = 150;
const MIN_CELL_SIZE = 90;

const props = defineProps<{
  state: GameState;
}>();

const round = computed(() => props.state.round);
const isRoundOver = computed(() => round.value !== null && round.value.outcome !== null);

const question = computed(() =>
  round.value === null ? null : props.state.questionSet.questions[round.value.questionIndex] ?? null,
);

const words = computed(() =>
  round.value === null || question.value === null
    ? []
    : getWordCells({ answer: question.value.answer, namedLetters: round.value.namedLetters, isRevealed: isRoundOver.value }),
);

const layout = computed(() =>
  getWordLayout({
    wordLengths: words.value.map((word) => word.length),
    areaWidth: WORD_AREA_WIDTH,
    areaHeight: WORD_AREA_HEIGHT,
    maxCellSize: MAX_CELL_SIZE,
    minCellSize: MIN_CELL_SIZE,
  }),
);

const { phase, rotation, isAnimated, init, destroy } = useWheelSpin({ getSpin: () => round.value?.lastSpin ?? null });

const sectorLabel = computed(() => getSpinLabel(round.value?.lastSpin ?? null));

const outcomeText = computed(() => {
  const outcome = round.value?.outcome;

  if (outcome?.kind !== 'won') {
    return 'Слово никто не отгадал';
  }

  const winner = props.state.teams.find(({ id }) => id === outcome.teamId);

  return `Отгадала команда «${winner?.name ?? ''}»!`;
});

onMounted(init);
onBeforeUnmount(destroy);
</script>

<style scoped>
.board-round {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  height: 100%;
  padding: 20px;
}

.board-round__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  height: 170px;
  padding: 0 40px 0 20px;
}

.board-round__status {
  text-align: right;
}

.board-round__number {
  margin: 12px 0 0;
  font-size: 64px;
  font-weight: 700;
  color: #f4f6fb;
}

.board-round__sector {
  margin: 4px 0 0;
  font-size: 54px;
  font-weight: 700;
  color: #ffd75e;
}

.board-round__message {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 196px;
  padding: 0 40px;
  text-align: center;
}

/* Вопрос в 2–3 строки — не меньше 54 px (спека 003, NFR-1) */
.board-round__question {
  margin: 0;
  font-size: 54px;
  line-height: 1.2;
  color: #f4f6fb;
  white-space: pre-line;
}

.board-round__outcome {
  margin: 0;
  font-size: 80px;
  font-weight: 800;
  line-height: 1.1;
  color: #ffd75e;
  text-shadow: 0 6px 30px rgba(0, 0, 0, 0.5);
}

.board-round__word {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
}

.board-round__teams {
  height: 150px;
}
</style>
