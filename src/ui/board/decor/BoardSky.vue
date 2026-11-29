<template>
  <div class="board-sky" aria-hidden="true">
    <span v-for="star in stars" :key="star.index" class="board-sky__star" :class="{ 'board-sky__star--twinkle': star.isTwinkling }" :style="star.style" />
  </div>
</template>

<script setup lang="ts">
import { scatter } from '@/ui/shared/scatter';

const STAR_COUNT = 90;
const STAR_SEED = 2026;
// Звёзды — в верхних 3/4 неба: внизу сугробы и карточки команд
const STAR_AREA_HEIGHT = 75;
const TWINKLE_SHARE = 0.35;

const stars = scatter({ count: STAR_COUNT, seed: STAR_SEED }).map(({ x, y, size, phase }, index) => ({
  index,
  isTwinkling: phase < TWINKLE_SHARE,
  style: {
    left: `${x * 100}%`,
    top: `${y * STAR_AREA_HEIGHT}%`,
    width: `${2 + Math.round(size * 3)}px`,
    height: `${2 + Math.round(size * 3)}px`,
    opacity: 0.4 + size * 0.6,
    animationDuration: `${2.5 + phase * 6}s`,
    animationDelay: `${-phase * 8}s`,
  },
}));
</script>

<style scoped>
/* Ночное небо со звёздами — фон всех экранов табло (спека 010, FR-1) */
.board-sky {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 120%, rgba(91, 155, 224, 0.25) 0%, transparent 55%),
    radial-gradient(ellipse at 50% 30%, #1f3a7a 0%, #0f1f4a 45%, var(--night-900) 100%);
}

.board-sky__star {
  position: absolute;
  background: #ffffff;
  border-radius: 50%;
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.8);
}

.board-sky__star--twinkle {
  animation-name: board-sky-twinkle;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}

@keyframes board-sky-twinkle {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.15;
  }
}
</style>
