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
          }"
          :style="cellStyle"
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
  }>(),
  {
    isAnswerVisible: false,
    isNumbered: false,
    isSelectable: false,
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
  background: linear-gradient(180deg, #2a4d9e 0%, #1a3270 100%);
  border: 2px solid rgba(255, 215, 94, 0.7);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.15);
}

.word-cells__cell--open {
  background: linear-gradient(180deg, #fffaf0 0%, #f1e4c6 100%);
  border-color: #ffd75e;
}

.word-cells__cell--hint {
  color: rgba(255, 255, 255, 0.35);
}

.word-cells__cell--hyphen {
  color: #ffd75e;
  background: none;
  border-color: transparent;
  box-shadow: none;
}

.word-cells__cell--selectable {
  cursor: pointer;
  border-color: #fff3c4;
}

.word-cells__cell--selectable:hover {
  background: #3a63c4;
}

.word-cells__big-number {
  font-weight: 800;
  color: #ffd75e;
}

.word-cells__number {
  position: absolute;
  top: 2px;
  left: 4px;
  font-size: 11px;
  font-weight: 600;
  color: #8fa3d6;
}

.word-cells__cell--open .word-cells__cell--selectable {
  cursor: pointer;
  border-color: #fff3c4;
}

.word-cells__cell--selectable:hover {
  background: #3a63c4;
}

.word-cells__big-number {
  font-weight: 800;
  color: #ffd75e;
}

.word-cells__number {
  color: #8a7a55;
}
</style>
