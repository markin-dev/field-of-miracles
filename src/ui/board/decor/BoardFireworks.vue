<template>
  <div class="board-fireworks" aria-hidden="true">
    <span v-for="burst in BURSTS" :key="burst.key" class="board-fireworks__burst" :style="burst.style">
      <span v-for="spark in SPARKS" :key="spark" class="board-fireworks__spark" :style="{ transform: `rotate(${spark * SPARK_ANGLE}deg)` }" />
    </span>
  </div>
</template>

<script setup lang="ts">
// Салют над итогами (спека 008, FR-5, Q3): вспышки по кругу, каждая — 12 искр; анимируются только transform и opacity
const SPARK_COUNT = 12;
const SPARK_ANGLE = 360 / SPARK_COUNT;
const SPARKS = Array.from({ length: SPARK_COUNT }, (_, index) => index);
const BURST_PERIOD_S = 2.8;

const BURSTS = [
  { x: 14, y: 22, color: '#ffd75e', delay: 0 },
  { x: 86, y: 18, color: '#ff5a64', delay: 0.6 },
  { x: 28, y: 9, color: '#5fe08a', delay: 1.2 },
  { x: 72, y: 34, color: '#7cc0ff', delay: 1.7 },
  { x: 50, y: 12, color: '#ffffff', delay: 2.2 },
].map(({ x, y, color, delay }, index) => ({
  key: index,
  style: {
    left: `${x}%`,
    top: `${y}%`,
    color,
    animationDuration: `${BURST_PERIOD_S}s`,
    animationDelay: `${delay}s`,
  },
}));
</script>

<style scoped>
.board-fireworks {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

/* Вспышка растёт из точки и гаснет; искры — лучи, повёрнутые вокруг центра */
.board-fireworks__burst {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  animation-name: board-fireworks-burst;
  animation-timing-function: ease-out;
  animation-iteration-count: infinite;
  animation-fill-mode: both;
}

.board-fireworks__spark {
  position: absolute;
  top: 0;
  left: -4px;
  width: 8px;
  height: 120px;
  transform-origin: 4px 0;
}

.board-fireworks__spark::after {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 8px;
  height: 44px;
  content: '';
  background: linear-gradient(180deg, transparent 0%, currentColor 100%);
  border-radius: 4px;
  box-shadow: 0 0 10px currentColor;
}

@keyframes board-fireworks-burst {
  0% {
    opacity: 0;
    transform: scale(0.1);
  }

  10% {
    opacity: 1;
  }

  55% {
    opacity: 0.9;
    transform: scale(1);
  }

  75%,
  100% {
    opacity: 0;
    transform: scale(1.15);
  }
}
</style>
