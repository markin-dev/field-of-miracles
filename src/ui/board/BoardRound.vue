<template>
  <div v-if="round !== null && question !== null" class="board-round" :class="{ 'board-round--two-rows': hasTwoTeamRows }">
    <header class="board-round__header">
      <BoardTitle is-compact />
      <div class="board-round__status">
        <p class="board-round__number">Раунд {{ shownState.currentRound }} из {{ shownState.roundCount }}</p>
        <!-- Пока барабан крутится, сектор не подписан — иначе итог виден раньше остановки -->
        <p v-if="sectorLabel !== '' && phase === 'hidden'" class="board-round__sector">
          Сектор: {{ sectorLabel }}<template v-if="snowballTargetIds.length > 0"> · ❄ Цель для снежка</template>
        </p>
      </div>
    </header>

    <div class="board-round__message">
      <p v-if="isRoundOver" class="board-round__outcome">{{ outcomeText }}</p>
      <p v-else class="board-round__question">{{ question.text }}</p>
    </div>

    <div class="board-round__word">
      <WordCells
        :words="words"
        :cell-size="layout.cellSize"
        :is-numbered="round.phase === 'cell' && !isRoundOver"
        :flip-delays="flipDelays"
      />
    </div>

    <BoardTeamStrip
      class="board-round__teams"
      :teams="shownState.teams"
      :has-two-rows="hasTwoTeamRows"
      :current-team-id="isRoundOver ? '' : round.currentTeamId"
      :eliminated-team-ids="round.eliminatedTeamIds"
      :scores="shownState.scores"
      :prize-team-ids="round.prizeTeamIds"
      :snowball-target-ids="snowballTargetIds"
    />

    <BoardAlphabet :named-letters="round.namedLetters" />

    <BoardConfetti v-if="confettiCount > 0" :key="confettiCount" />

    <BoardWheel
      :phase="wheelPhase"
      :rotation="rotation"
      :is-animated="isAnimated"
      :spin-duration-ms="spinDurationMs"
      :sector-index="state.round?.lastSpin?.sectorIndex ?? -1"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { getSnowballTargets } from '@/game/round/getSnowballTargets';
import { getWordCells } from '@/game/round/getWordCells';
import type { GameState } from '@/game/types';
import { GAME_CONFIG } from '@/game/config';
import { WHEEL_SECTORS } from '@/game/wheel';
import type { BoardSound } from '@/ui/composables/useBoardSound';
import { DEBUG_SPEED, useDebugSettings } from '@/ui/composables/useDebugSettings';
import { useRevealedState } from '@/ui/composables/useRevealedState';
import { useWheelSpin } from '@/ui/composables/useWheelSpin';
import { getSpinLabel } from '@/ui/shared/sectorView';
import WordCells from '@/ui/shared/WordCells.vue';
import BoardAlphabet from './BoardAlphabet.vue';
import BoardTeamStrip from './BoardTeamStrip.vue';
import BoardTitle from './BoardTitle.vue';
import BoardWheel from './BoardWheel.vue';
import BoardConfetti from './decor/BoardConfetti.vue';
import { getCrackleTimes } from './getCrackleTimes';
import { getFlipDelays } from './getFlipDelays';
import { getRoundSounds } from './getRoundSounds';
import { getSectorSound } from './getSectorSound';
import { getWordLayout } from './getWordLayout';
import { isRoundJustWon } from './isRoundJustWon';

// Зона слова в пикселях сцены — см. «Табло: раскладка» в specs/005-turns-scoring/plan.md и specs/010-new-year-look/plan.md
const WORD_AREA_WIDTH = 1880;
const WORD_AREA_HEIGHT = 250;
const TWO_ROW_WORD_AREA_HEIGHT = 196;
const MAX_CELL_SIZE = 150;
const MIN_CELL_SIZE = 90;
// Клетки одной буквы переворачиваются по очереди (спека 010, FR-7)
const FLIP_STEP_MS = 150;

const props = defineProps<{
  state: GameState;
  // Звук табло — один на окно, создаётся в BoardScreen (спека 009)
  sound: BoardSound;
}>();

// Барабан в статике и ускорение — настройки админской панели (спека 007)
const debugSettings = useDebugSettings();

// Барабан крутится по настоящему состоянию, а всё остальное до остановки показывается как до вращения (спека 005, FR-18)
const wheel = useWheelSpin({
  getSpin: () => props.state.round?.lastSpin ?? null,
  getSpeed: () => (debugSettings.settings.value.isFast ? DEBUG_SPEED : 1),
  // Треск по тому же пути и кривой, что у диска; отменили вращение — треск обрывается (спека 009, FR-2, FR-5)
  onSpinStart: (path) => props.sound.startCrackle(getCrackleTimes({ ...path, sectorCount: WHEEL_SECTORS.length })),
  onSpinCancel: () => props.sound.stopCrackle(),
});

const { phase, rotation, isAnimated, spinDurationMs } = wheel;
// Звук сектора — в момент остановки, вместе с крупной надписью (спека 009, FR-2)
watch(phase, (next, previous) => {
  const sector = WHEEL_SECTORS[props.state.round?.lastSpin?.sectorIndex ?? -1];
  const sound = previous === 'spinning' && next === 'result' && sector !== undefined ? getSectorSound(sector) : null;

  if (sound !== null) {
    props.sound.play([{ name: sound, delayMs: 0 }]);
  }
});

const wheelPhase = computed(() => (phase.value === 'hidden' && debugSettings.settings.value.isWheelShown ? 'static' : phase.value));

const revealed = useRevealedState({ getState: () => props.state, isSpinning: () => phase.value === 'spinning' });
const shownState = revealed.revealedState;
const round = computed(() => shownState.value.round);
const hasTwoTeamRows = computed(() => shownState.value.teams.length > 4);

const snowballTargetIds = computed(() =>
  phase.value === 'spinning' ? [] : getSnowballTargets(shownState.value).map(({ id }) => id),
);

const isRoundOver = computed(() => round.value !== null && round.value.outcome !== null);

const question = computed(() =>
  round.value === null ? null : shownState.value.questionSet.questions[round.value.questionIndex] ?? null,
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
    areaHeight: hasTwoTeamRows.value ? TWO_ROW_WORD_AREA_HEIGHT : WORD_AREA_HEIGHT,
    maxCellSize: MAX_CELL_SIZE,
    minCellSize: MIN_CELL_SIZE,
  }),
);

// Анимации — по показанному состоянию: во время вращения буквы не переворачиваются (спека 010, FR-11)
const roundKey = computed(() => `${shownState.value.currentRound}:${round.value?.questionIndex ?? -1}`);

const openCellNumbers = computed(() =>
  words.value.flat().flatMap((cell) => (cell.kind === 'letter' && cell.isOpen ? [cell.number] : [])),
);

const flipDelays = ref<Record<number, number>>({});

watch([roundKey, openCellNumbers], ([nextKey, nextOpen], [previousKey, previousOpen]) => {
  flipDelays.value = getFlipDelays({
    current: flipDelays.value,
    isSameRound: nextKey === previousKey,
    previousOpen,
    nextOpen,
    stepMs: FLIP_STEP_MS,
  });
});

// Новый номер — новый показ конфетти, без таймеров
const confettiCount = ref(0);

// Звуки — по тому же показанному состоянию, что и анимации: пока барабан крутится, они ждут (спека 009, FR-4)
watch(shownState, (next, previous) => {
  if (isRoundJustWon({ previous, next })) {
    confettiCount.value += 1;
  }

  props.sound.play(getRoundSounds({ previous, next }));
});

const sectorLabel = computed(() => getSpinLabel(props.state.round?.lastSpin ?? null));

const outcomeText = computed(() => {
  const outcome = round.value?.outcome;

  if (outcome?.kind !== 'won') {
    return 'Слово никто не отгадал';
  }

  const winner = shownState.value.teams.find(({ id }) => id === outcome.teamId);

  return `Отгадала команда «${winner?.name ?? ''}»! Бонус +${GAME_CONFIG.wordBonus}`;
});

onMounted(() => {
  debugSettings.init();
  wheel.init();
  revealed.init();
});

onBeforeUnmount(() => {
  debugSettings.destroy();
  wheel.destroy();
  revealed.destroy();
});
</script>

<style scoped>
.board-round {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  height: 100%;
  /* Сверху — место под гирлянду (спека 010, FR-3) */
  padding: 44px 20px 20px;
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
  height: 180px;
  padding: 0 40px;
  text-align: center;
}

/* Вопрос в 2–3 строки — не меньше 54 px (спека 003, NFR-1) */
.board-round__question {
  position: relative;
  z-index: 1;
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
  height: 260px;
}

.board-round--two-rows {
  gap: 8px;
}

.board-round--two-rows .board-round__header {
  height: 126px;
}

.board-round--two-rows .board-round__number {
  margin-top: 0;
  font-size: 54px;
}

.board-round--two-rows .board-round__message {
  height: auto;
  min-height: 65px;
}

.board-round--two-rows .board-round__question {
  /* Наклонная табличка выступает за край низкой шапки. */
  margin-top: 48px;
}

.board-round--two-rows .board-round__teams {
  height: auto;
}
</style>
