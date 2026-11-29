<template>
  <div class="garland" :class="{ 'garland--blinking': isBlinking }" aria-hidden="true">
    <!-- Провод растягивается по ширине, лампочки — нет: они отдельными элементами -->
    <svg class="garland__wire" :viewBox="`0 0 ${count * SAG_WIDTH} ${WIRE_HEIGHT}`" preserveAspectRatio="none">
      <path :d="wirePath" fill="none" stroke="#1d2a1f" stroke-width="3" vector-effect="non-scaling-stroke" />
    </svg>

    <span
      v-for="bulb in bulbs"
      :key="bulb.index"
      class="garland__bulb"
      :class="`garland__bulb--${bulb.color}`"
      :style="bulb.style"
      data-test="garland-bulb"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

// Высоту задаёт место использования через --garland-height (по умолчанию 44 px — табло)
const SAG_WIDTH = 100;
const WIRE_HEIGHT = 44;
const SAG_DEPTH = 24;
const COLORS = ['red', 'gold', 'green', 'blue'];

// Мигают четыре группы по очереди: медленно, без резких вспышек (спека 010, Q3)
const BLINK_STEP_S = 0.6;

const props = withDefaults(
  defineProps<{
    // Число лампочек
    count: number;
    // Табло — мигает; пульт — неподвижная (спека 010, FR-12)
    isBlinking?: boolean;
  }>(),
  {
    isBlinking: false,
  },
);

const wirePath = computed(() =>
  Array.from({ length: props.count }, (_, index) => {
    const start = index * SAG_WIDTH;

    return `${index === 0 ? 'M0 4 ' : ''}Q${start + SAG_WIDTH / 2} ${4 + SAG_DEPTH * 2} ${start + SAG_WIDTH} 4`;
  }).join(' '),
);

const bulbs = computed(() =>
  Array.from({ length: props.count }, (_, index) => ({
    index,
    color: COLORS[index % COLORS.length],
    style: {
      left: `${((index + 0.5) / props.count) * 100}%`,
      animationDelay: `${(index % COLORS.length) * BLINK_STEP_S}s`,
    },
  })),
);
</script>

<style scoped>
.garland {
  --bulb-width: calc(var(--garland-height, 44px) * 0.36);

  position: relative;
  width: 100%;
  height: var(--garland-height, 44px);
  pointer-events: none;
}

.garland__wire {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* Лампочка висит в нижней точке провисания провода; цоколь — тёмная «шапочка» */
.garland__bulb {
  position: absolute;
  top: 38%;
  width: var(--bulb-width);
  height: calc(var(--bulb-width) * 1.45);
  border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%;
  transform: translateX(-50%);
}

.garland__bulb::before {
  position: absolute;
  top: -18%;
  left: 25%;
  width: 50%;
  height: 26%;
  content: '';
  background: #2b2b2b;
  border-radius: 2px;
}

.garland__bulb--red {
  background: radial-gradient(circle at 35% 35%, #ffd0d0 0%, #ff4a4a 40%, #a3121c 100%);
  box-shadow: 0 0 calc(var(--bulb-width) * 0.9) rgba(255, 74, 74, 0.7);
}

.garland__bulb--gold {
  background: radial-gradient(circle at 35% 35%, #fff8d6 0%, #ffd75e 40%, #b8860b 100%);
  box-shadow: 0 0 calc(var(--bulb-width) * 0.9) rgba(255, 215, 94, 0.7);
}

.garland__bulb--green {
  background: radial-gradient(circle at 35% 35%, #d6ffe0 0%, #3ddc6e 40%, #146b32 100%);
  box-shadow: 0 0 calc(var(--bulb-width) * 0.9) rgba(61, 220, 110, 0.6);
}

.garland__bulb--blue {
  background: radial-gradient(circle at 35% 35%, #d8ecff 0%, #4aa8ff 40%, #154f9e 100%);
  box-shadow: 0 0 calc(var(--bulb-width) * 0.9) rgba(74, 168, 255, 0.6);
}

/* Только прозрачность: её браузер анимирует дёшево (specs/010-new-year-look/plan.md) */
.garland--blinking .garland__bulb {
  animation: garland-blink 2.4s ease-in-out infinite;
}

@keyframes garland-blink {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.35;
  }
}
</style>
