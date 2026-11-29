<template>
  <div class="board-confetti" :class="{ 'board-confetti--waves': isRepeating }" aria-hidden="true">
    <span v-for="piece in pieces" :key="piece.index" class="board-confetti__piece" :style="piece.style" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { scatter } from '@/ui/shared/scatter';

const PIECE_COUNT = 110;
const CONFETTI_SEED = 1231231;
const COLORS = ['#ffd75e', '#fff3c4', '#c8323c', '#2f8f4e', '#ffffff'];

// Всё конфетти укладывается в 2 с (спека 010, FR-10): падение до 1,6 с плюс задержка до 0,4 с
const FASTEST_FALL_S = 1.1;
const FALL_RANGE_S = 0.5;
const MAX_DELAY_S = 0.4;
// Экран итогов: волна раз в 4 с, пока открыт победитель (спека 008, FR-5)
const WAVE_PERIOD_S = 4;

const props = withDefaults(
  defineProps<{
    isRepeating?: boolean;
  }>(),
  {
    isRepeating: false,
  },
);

const points = scatter({ count: PIECE_COUNT, seed: CONFETTI_SEED });

const pieces = computed(() =>
  points.map(({ x, y, size, phase }, index) => ({
    index,
    style: {
      left: `${x * 100}%`,
      width: `${10 + Math.round(size * 10)}px`,
      height: `${16 + Math.round(phase * 14)}px`,
      background: COLORS[index % COLORS.length],
      animationDuration: props.isRepeating ? `${WAVE_PERIOD_S}s` : `${FASTEST_FALL_S + phase * FALL_RANGE_S}s`,
      animationDelay: `${y * MAX_DELAY_S}s`,
      '--confetti-spin': `${phase > 0.5 ? '' : '-'}${360 + Math.round(size * 540)}deg`,
    },
  })),
);
</script>

<style scoped>
/* Поверх игры, но под барабаном; один раз — новый показ получает новый key (specs/010-new-year-look/plan.md) */
.board-confetti {
  position: absolute;
  inset: 0;
  z-index: 4;
  overflow: hidden;
  pointer-events: none;
}

.board-confetti__piece {
  position: absolute;
  top: 0;
  border-radius: 3px;
  opacity: 0;
  animation-name: board-confetti-fall;
  animation-timing-function: cubic-bezier(0.25, 0.6, 0.5, 1);
  animation-fill-mode: both;
}

@keyframes board-confetti-fall {
  0% {
    opacity: 1;
    transform: translateY(-60px) rotate(0deg);
  }

  85% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translateY(1100px) rotate(var(--confetti-spin));
  }
}

/* Волны: падение занимает первые 40 % периода, остальное время — пауза до следующей волны */
.board-confetti--waves .board-confetti__piece {
  animation-name: board-confetti-wave;
  animation-iteration-count: infinite;
}

@keyframes board-confetti-wave {
  0% {
    opacity: 1;
    transform: translateY(-60px) rotate(0deg);
  }

  34% {
    opacity: 1;
  }

  40%,
  100% {
    opacity: 0;
    transform: translateY(1100px) rotate(var(--confetti-spin));
  }
}
</style>
