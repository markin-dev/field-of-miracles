<template>
  <div class="board-snow" aria-hidden="true">
    <span v-for="flake in flakes" :key="flake.index" class="board-snow__fall" :style="flake.fallStyle">
      <span class="board-snow__flake" :style="flake.flakeStyle" />
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { scatter } from '@/ui/shared/scatter';

const SNOW_SEED = 1231;
const MIN_SIZE = 5;
const SIZE_RANGE = 11;
// Крупные снежинки «ближе» — падают быстрее
const SLOWEST_FALL_S = 18;
const FALL_RANGE_S = 9;

const props = defineProps<{
  // Сколько снежинок одновременно (спека 010, NFR-1: не больше 120)
  count: number;
}>();

const flakes = computed(() =>
  scatter({ count: props.count, seed: SNOW_SEED }).map(({ x, y, size, phase }, index) => {
    const fallSeconds = SLOWEST_FALL_S - size * FALL_RANGE_S;
    const pixels = MIN_SIZE + Math.round(size * SIZE_RANGE);

    return {
      index,
      // Отрицательная задержка: снег уже идёт, когда табло открылось
      fallStyle: {
        left: `${x * 100}%`,
        animationDuration: `${fallSeconds}s`,
        animationDelay: `${-y * fallSeconds}s`,
      },
      flakeStyle: {
        width: `${pixels}px`,
        height: `${pixels}px`,
        opacity: 0.45 + size * 0.5,
        animationDuration: `${3 + phase * 3}s`,
        animationDelay: `${-phase * 6}s`,
      },
    };
  }),
);
</script>

<style scoped>
/* Снег позади всего содержимого табло (спека 010, FR-2); анимируется только transform */
.board-snow {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.board-snow__fall {
  position: absolute;
  top: 0;
  animation-name: board-snow-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.board-snow__flake {
  display: block;
  background: radial-gradient(circle, #ffffff 0%, rgba(255, 255, 255, 0.85) 45%, rgba(255, 255, 255, 0) 72%);
  border-radius: 50%;
  animation-name: board-snow-sway;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
}

@keyframes board-snow-fall {
  from {
    transform: translateY(-40px);
  }

  to {
    transform: translateY(1120px);
  }
}

@keyframes board-snow-sway {
  from {
    transform: translateX(-18px);
  }

  to {
    transform: translateX(18px);
  }
}
</style>
