<template>
  <div class="board-winter-scene" aria-hidden="true">
    <!-- Сугробы: сцена всегда 1920 × 1080, поэтому координаты — прямо в пикселях сцены -->
    <svg class="board-winter-scene__drifts" viewBox="0 0 1920 1080" preserveAspectRatio="none">
      <defs>
        <linearGradient id="winter-drift-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#cfe2f7" />
          <stop offset="100%" stop-color="#8fb3dc" />
        </linearGradient>

        <linearGradient id="winter-drift-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="100%" stop-color="#c9dcf2" />
        </linearGradient>
      </defs>

      <path
        d="M0 1080 L0 985 C 220 950, 420 1000, 700 975 S 1180 945, 1420 980 S 1760 950, 1920 970 L1920 1080 Z"
        fill="url(#winter-drift-back)"
      />

      <path
        d="M0 1080 L0 1015 C 260 985, 520 1035, 860 1010 S 1380 985, 1620 1020 S 1840 1000, 1920 1008 L1920 1080 Z"
        fill="url(#winter-drift-front)"
      />
    </svg>

    <FirBranch class="board-winter-scene__branch board-winter-scene__branch--left" />
    <FirBranch class="board-winter-scene__branch board-winter-scene__branch--right" />
  </div>
</template>

<script setup lang="ts">
import FirBranch from './FirBranch.vue';
</script>

<style scoped>
/* Только на заставке и в конце игры: в раунде место занято игрой (спека 010, FR-4, Q6) */
.board-winter-scene {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.board-winter-scene__drifts {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* Ветки — под гирляндой, в верхних углах */
.board-winter-scene__branch {
  position: absolute;
  top: 30px;
}

.board-winter-scene__branch--left {
  left: 0;
}

.board-winter-scene__branch--right {
  right: 0;
  transform: scaleX(-1);
}
</style>
