<template>
  <div class="word-cells" :style="containerStyle">
    <div v-for="(word, wordIndex) in words" :key="wordIndex" class="word-cells__word" :style="wordStyle">
      <template v-for="(cell, cellIndex) in word" :key="cellIndex">
        <span v-if="cell.kind === 'hyphen'" class="word-cells__cell word-cells__cell--hyphen" :style="cellStyle">-</span>

        <span
          v-else
          class="word-cells__cell"
          :class="{
            'word-cells__cell--open': cell.isOpen,
            'word-cells__cell--hint': !cell.isOpen && isAnswerVisible,
            'word-cells__cell--selectable': isSelectable && !cell.isOpen,
            'word-cells__cell--flip': cell.isOpen && flipDelays[cell.number] !== undefined,
          }"
          :style="[cellStyle, cell.isOpen ? getFlipStyle(cell.number) : {}]"
          data-test="word-cell"
          @click="select(cell)"
        >
          <span v-if="isNumbered && isAnswerVisible" class="word-cells__number">{{ cell.number }}</span>

          <!-- Табло во время «Плюса»: номер вместо закрытой буквы (спека 005, FR-17) -->
          <span v-if="isNumbered && !isAnswerVisible && !cell.isOpen" class="word-cells__big-number" :style="bigNumberStyle">
            {{ cell.number }}
          </span>

          <!-- На табло закрытая буква не попадает даже в разметку (спека 003, AC-10) -->
          <template v-else>{{ cell.isOpen || isAnswerVisible ? cell.letter : '' }}</template>
        </span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { WordCell } from '@/game/round/getWordCells';
import { getCellGap, getLineGap, getWordGap } from './wordGaps';

const props = withDefaults(
  defineProps<{
    words: WordCell[][];
    cellSize: number;
    // Пульт: закрытые буквы видны бледно — ведущему
    isAnswerVisible?: boolean;
    isNumbered?: boolean;
    // Пульт во время «Плюса»: закрытую клетку можно нажать
    isSelectable?: boolean;
    // Табло: номер клетки → задержка переворота, мс (спека 010, FR-7)
    flipDelays?: Record<number, number>;
  }>(),
  {
    isAnswerVisible: false,
    isNumbered: false,
    isSelectable: false,
    flipDelays: () => ({}),
  },
);

const emit = defineEmits<{
  select: [cellNumber: number];
}>();

const select = (cell: WordCell): void => {
  if (props.isSelectable && cell.kind === 'letter' && !cell.isOpen) {
    emit('select', cell.number);
  }
};

const getFlipStyle = (cellNumber: number): Record<string, string> => {
  const delay = props.flipDelays[cellNumber];

  return delay === undefined ? {} : { animationDelay: `${delay}ms` };
};

// Номер на табло — не мельче 54 px при клетке 90 px (docs/product.md, «Табло»)
const bigNumberStyle = computed(() => ({ fontSize: `${Math.round(props.cellSize * 0.6)}px` }));

const containerStyle = computed(() => ({
  columnGap: `${getWordGap(props.cellSize)}px`,
  rowGap: `${getLineGap(props.cellSize)}px`,
}));

const wordStyle = computed(() => ({ gap: `${getCellGap(props.cellSize)}px` }));

const cellStyle = computed(() => ({
  width: `${props.cellSize}px`,
  height: `${props.cellSize}px`,
  fontSize: `${Math.round(props.cellSize * 0.7)}px`,
  borderRadius: `${Math.round(props.cellSize * 0.12)}px`,
}));
</script>

<style scoped>
.word-cells {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
}

.word-cells__word {
  display: flex;
}

.word-cells__cell {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  line-height: 1;
  color: #1b1b2e;
  /* Закрытая клетка — ледяная плитка с золотой рамкой (спека 010, FR-6) */
  background: linear-gradient(160deg, #78b8f0 0%, #3a7bd0 45%, var(--ice-dark) 100%);
  border: 2px solid rgba(255, 215, 94, 0.8);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.35),
    inset 0 -3px 0 rgba(0, 0, 0, 0.2);
}

/* Иней по углам плитки */
.word-cells__cell::before {
  position: absolute;
  inset: 0;
  content: '';
  pointer-events: none;
  background:
    radial-gradient(circle at 0 0, rgba(255, 255, 255, 0.55) 0, rgba(255, 255, 255, 0) 30%),
    radial-gradient(circle at 100% 100%, rgba(255, 255, 255, 0.35) 0, rgba(255, 255, 255, 0) 24%);
  border-radius: inherit;
}

/* Открытая — белая, как снег */
.word-cells__cell--open {
  background: linear-gradient(180deg, #ffffff 0%, var(--snow-shade) 100%);
  border-color: var(--gold);
}

.word-cells__cell--open::before,
.word-cells__cell--hyphen::before {
  display: none;
}

/*
 * Переворот: первую половину клетка ещё ледяная и без буквы и поворачивается ребром,
 * вторую — уже снежная, с буквой и золотой вспышкой. До своей очереди клетка выглядит закрытой (backwards).
 */
.word-cells__cell--flip {
  animation: word-cells-flip 0.6s ease-in-out backwards;
}

@keyframes word-cells-flip {
  0% {
    color: transparent;
    background: linear-gradient(160deg, #78b8f0 0%, #3a7bd0 45%, var(--ice-dark) 100%);
    transform: perspective(600px) rotateY(0deg);
  }

  50% {
    color: transparent;
    background: linear-gradient(160deg, #78b8f0 0%, #3a7bd0 45%, var(--ice-dark) 100%);
    transform: perspective(600px) rotateY(90deg);
  }

  50.01% {
    color: #1b1b2e;
    background: linear-gradient(180deg, #ffffff 0%, var(--snow-shade) 100%);
    transform: perspective(600px) rotateY(-90deg);
  }

  80% {
    box-shadow: 0 0 40px 12px rgba(255, 215, 94, 0.9);
    transform: perspective(600px) rotateY(0deg);
  }

  100% {
    transform: perspective(600px) rotateY(0deg);
  }
}

.word-cells__cell--hint {
  color: rgba(255, 255, 255, 0.45);
}

.word-cells__cell--hyphen {
  color: var(--gold);
  background: none;
  border-color: transparent;
  box-shadow: none;
}

.word-cells__cell--selectable {
  cursor: pointer;
  border-color: var(--gold-light);
}

.word-cells__cell--selectable:hover {
  background: linear-gradient(160deg, #9fd0ff 0%, #5d9ce6 100%);
}

.word-cells__big-number {
  position: relative;
  font-weight: 800;
  color: var(--gold);
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.6);
}

.word-cells__number {
  position: absolute;
  top: 2px;
  left: 4px;
  font-size: 11px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
}

.word-cells__cell--open .word-cells__number {
  color: #8a7a55;
}
</style>
