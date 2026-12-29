<template>
  <div
    class="board-wheel"
    :class="{ 'board-wheel--visible': phase !== 'hidden', 'board-wheel--spinning': phase === 'spinning' }"
  >
    <div class="board-wheel__wheel">
      <div class="board-wheel__disc" :style="discStyle">
        <svg class="board-wheel__svg" viewBox="-500 -500 1000 1000" aria-hidden="true">
          <circle r="498" fill="#ffd75e" />

          <g v-for="sector in sectors" :key="sector.index">
            <path :d="sector.path" :fill="sector.colors.fill" stroke="#ffd75e" stroke-width="4" />

            <text
              class="board-wheel__label"
              :transform="`rotate(${sector.middleAngle}) translate(0 ${-LABEL_RADIUS}) rotate(90)`"
              :fill="sector.colors.text"
              :textLength="sector.textLength"
              :lengthAdjust="sector.textLength === undefined ? undefined : 'spacingAndGlyphs'"
              text-anchor="middle"
              dominant-baseline="central"
            >
              {{ sector.label }}
            </text>
          </g>

          <circle r="70" fill="#ffd75e" stroke="#b8860b" stroke-width="8" />
          <circle r="24" fill="#b8860b" />
        </svg>
      </div>

      <!-- Обод с лампочками неподвижен: огни бегут сами, а не вместе с диском (specs/010-new-year-look/plan.md) -->
      <svg
        class="board-wheel__rim"
        :class="{ 'board-wheel__rim--running': phase === 'spinning' }"
        viewBox="-520 -520 1040 1040"
        aria-hidden="true"
      >
        <!-- Тёмно-красный обод с золотой каймой: на нём огни видны, на золоте — сливались; между лампочками и каймой — зазор -->
        <circle r="502" fill="none" stroke="#6e1018" stroke-width="30" />
        <circle r="487" fill="none" stroke="#ffd75e" stroke-width="3" />
        <circle r="517" fill="none" stroke="#ffd75e" stroke-width="3" />

        <!-- Ореол — второй круг, а не filter: фильтр на каждой мигающей лампочке дорог -->
        <g v-for="bulb in RIM_BULBS" :key="bulb.index" class="board-wheel__bulb" :style="{ animationDelay: bulb.delay }">
          <circle :cx="bulb.x" :cy="bulb.y" r="11" :fill="bulb.color" opacity="0.35" />
          <circle :cx="bulb.x" :cy="bulb.y" r="8" :fill="bulb.color" />
        </g>
      </svg>

      <svg class="board-wheel__pointer" viewBox="0 0 80 90" aria-hidden="true">
        <path d="M4 4 H76 L40 86 Z" fill="#fff3c4" stroke="#b8860b" stroke-width="6" stroke-linejoin="round" />
      </svg>

      <p v-if="phase === 'result' && resultLabel !== ''" class="board-wheel__result">{{ resultLabel }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { WHEEL_SECTORS } from '@/game/wheel';
import type { WheelPhase } from '@/ui/composables/useWheelSpin';
import { getSectorColors, getSectorLabel } from '@/ui/shared/sectorView';
import { SPIN_EASING } from '@/ui/shared/wheelTiming';

// В единицах viewBox (барабан 1000, на сцене — 960 px)
const RADIUS = 490;
const LABEL_RADIUS = 300;
const LABEL_FONT_SIZE = 57;

// Подпись помещается между ступицей и ободом; длинная ужимается по длине, высота букв остаётся (NFR-2)
const MAX_LABEL_LENGTH = 340;
const CHAR_WIDTH_RATIO = 0.62;

// Лампочки по ободу: во время вращения огонёк бежит по кругу за CHASE_S (спека 010, FR-5)
const RIM_BULB_COUNT = 36;
const RIM_RADIUS = 502;
const CHASE_S = 1.2;

const RIM_BULBS = Array.from({ length: RIM_BULB_COUNT }, (_, index) => {
  const angle = (index / RIM_BULB_COUNT) * 2 * Math.PI;

  return {
    index,
    x: RIM_RADIUS * Math.sin(angle),
    y: -RIM_RADIUS * Math.cos(angle),
    color: index % 2 === 0 ? '#fff6d8' : '#ffd75e',
    delay: `${-((RIM_BULB_COUNT - index) / RIM_BULB_COUNT) * CHASE_S}s`,
  };
});

const props = withDefaults(
  defineProps<{
    // static — барабан неподвижно по кнопке админской панели, без надписи результата (спека 007, FR-4)
    phase?: WheelPhase | 'static';
    rotation: number;
    isAnimated?: boolean;
    // Сектор последнего вращения — для крупной надписи после остановки
    sectorIndex?: number;
    // С ускорением админской панели вращение короче (спека 007, FR-6)
    spinDurationMs: number;
  }>(),
  {
    phase: 'hidden',
    isAnimated: false,
    sectorIndex: -1,
  },
);

const toPoint = (angle: number): string => {
  const radians = (angle * Math.PI) / 180;

  return `${RADIUS * Math.sin(radians)} ${-RADIUS * Math.cos(radians)}`;
};

const sectorAngle = 360 / WHEEL_SECTORS.length;

const sectors = WHEEL_SECTORS.map((sector, index) => {
  const label = getSectorLabel(sector);
  const estimatedLength = label.length * LABEL_FONT_SIZE * CHAR_WIDTH_RATIO;

  return {
    index,
    label,
    colors: getSectorColors({ sector, index }),
    middleAngle: (index + 0.5) * sectorAngle,
    path: `M0 0 L${toPoint(index * sectorAngle)} A${RADIUS} ${RADIUS} 0 0 1 ${toPoint((index + 1) * sectorAngle)} Z`,
    textLength: estimatedLength > MAX_LABEL_LENGTH ? MAX_LABEL_LENGTH : undefined,
  };
});

const resultLabel = computed(() => {
  const sector = WHEEL_SECTORS[props.sectorIndex];

  return sector === undefined ? '' : getSectorLabel(sector);
});

const discStyle = computed(() => ({
  transform: `rotate(${props.rotation}deg)`,
  transitionDuration: props.isAnimated ? `${props.spinDurationMs}ms` : '0ms',
  // Кривая общая с треском (спека 009): быстрый разгон и долгое замедление
  transitionTimingFunction: `cubic-bezier(${SPIN_EASING.join(', ')})`,
}));
</script>

<style scoped>
.board-wheel {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  visibility: hidden;
  background: rgba(3, 8, 20, 0.78);
  opacity: 0;
  transition:
    opacity 0.4s,
    visibility 0.4s;
}

.board-wheel--visible {
  visibility: visible;
  opacity: 1;
}

.board-wheel--spinning {
  transition-duration: var(--wheel-entry-duration, 0.4s);
}

/* Обод шире диска на 20 px с каждой стороны, масштаб тот же: 1040 единиц на 1000 px, как у диска 1000 на 960 */
.board-wheel__rim {
  position: absolute;
  inset: -20px;
}

.board-wheel__rim--running .board-wheel__bulb {
  animation: board-wheel-chase 1.2s linear infinite;
}

@keyframes board-wheel-chase {
  0%,
  20% {
    opacity: 1;
  }

  30%,
  100% {
    opacity: 0.25;
  }
}

/* NFR-2: барабан не меньше 3/4 высоты сцены */
.board-wheel__wheel {
  position: relative;
  width: 960px;
  height: 960px;
}

.board-wheel__disc {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
  transition-property: transform;
}

.board-wheel__svg {
  display: block;
  width: 100%;
  height: 100%;
}

.board-wheel__label {
  font-family: inherit;
  font-size: 57px;
  font-weight: 800;
}

.board-wheel__pointer {
  position: absolute;
  top: -40px;
  left: 50%;
  width: 80px;
  height: 90px;
  margin-left: -40px;
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.5));
}

/* NFR-2: название сектора не меньше 1/6 высоты сцены (180 px) */
.board-wheel__result {
  position: absolute;
  top: 50%;
  left: 50%;
  margin: 0;
  font-size: 190px;
  font-weight: 900;
  line-height: 1;
  color: #ffd75e;
  white-space: nowrap;
  text-shadow:
    0 8px 0 #7a5500,
    0 0 60px rgba(0, 0, 0, 0.9),
    0 0 120px rgba(0, 0, 0, 0.8);
  transform: translate(-50%, -50%);
}
</style>
