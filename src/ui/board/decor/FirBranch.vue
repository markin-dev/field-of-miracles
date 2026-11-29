<template>
  <svg class="fir-branch" viewBox="0 0 460 300" aria-hidden="true">
    <g v-for="layer in BRANCH_LAYERS" :key="layer.color" :stroke="layer.color" stroke-width="6" stroke-linecap="round">
      <line v-for="needle in needles" :key="needle.key" :x1="needle.x1" :y1="needle.y1 + layer.offset" :x2="needle.x2" :y2="needle.y2 + layer.offset" />
    </g>

    <path :d="STEM_PATH" fill="none" stroke="#4a2f1a" stroke-width="9" stroke-linecap="round" />

    <!-- Снег комками поверх ветки -->
    <ellipse v-for="lump in snowLumps" :key="lump.key" :cx="lump.x" :cy="lump.y" :rx="lump.rx" ry="9" fill="#ffffff" opacity="0.92" />

    <g v-for="ornament in ORNAMENTS" :key="ornament.x">
      <line :x1="ornament.x" :y1="ornament.top" :x2="ornament.x" :y2="ornament.y - ornament.radius" stroke="#e8d9a8" stroke-width="2" />
      <rect :x="ornament.x - 8" :y="ornament.y - ornament.radius - 8" width="16" height="10" rx="2" fill="#d9b84a" />
      <circle :cx="ornament.x" :cy="ornament.y" :r="ornament.radius" :fill="ornament.color" />
      <circle :cx="ornament.x - ornament.radius * 0.35" :cy="ornament.y - ornament.radius * 0.35" :r="ornament.radius * 0.28" fill="#ffffff" opacity="0.55" />
    </g>
  </svg>
</template>

<script setup lang="ts">
// Еловая ветка: стебель — кривая Безье от угла сцены вправо-вниз, хвоинки — короткие штрихи по обе стороны
const STEM = { startX: 0, startY: 30, controlX: 200, controlY: 20, endX: 420, endY: 100 };
const STEM_PATH = `M${STEM.startX} ${STEM.startY} Q${STEM.controlX} ${STEM.controlY} ${STEM.endX} ${STEM.endY}`;
const NEEDLE_COUNT = 48;
const NEEDLE_LENGTH = 46;

// Тёмный слой снизу и светлый сверху — объём без градиентов
const BRANCH_LAYERS = [
  { color: '#123f22', offset: 4 },
  { color: '#2b7a41', offset: 0 },
];

const ORNAMENTS = [
  { x: 150, top: 32, y: 150, radius: 30, color: '#c8323c' },
  { x: 300, top: 52, y: 210, radius: 36, color: '#ffd75e' },
  { x: 390, top: 82, y: 160, radius: 24, color: '#2f6fd0' },
];

const getStemPoint = (t: number): { x: number; y: number } => ({
  x: (1 - t) ** 2 * STEM.startX + 2 * (1 - t) * t * STEM.controlX + t ** 2 * STEM.endX,
  y: (1 - t) ** 2 * STEM.startY + 2 * (1 - t) * t * STEM.controlY + t ** 2 * STEM.endY,
});

const SNOW_LUMPS = [
  { t: 0.12, rx: 30 },
  { t: 0.34, rx: 38 },
  { t: 0.58, rx: 30 },
  { t: 0.8, rx: 22 },
];

const snowLumps = SNOW_LUMPS.map(({ t, rx }, index) => {
  const { x, y } = getStemPoint(t);

  return { key: index, x, y: y - 8, rx };
});

const needles = Array.from({ length: NEEDLE_COUNT }, (_, index) => {
  const t = (index + 1) / (NEEDLE_COUNT + 1);
  const { x, y } = getStemPoint(t);
  // К концу ветки хвоинки короче
  const length = NEEDLE_LENGTH * (1 - t * 0.45);
  const side = index % 2 === 0 ? -1 : 1;

  return {
    key: index,
    x1: x,
    y1: y,
    x2: x + length * 0.55,
    y2: y + side * length,
  };
});
</script>

<style scoped>
.fir-branch {
  display: block;
  width: 460px;
  height: 300px;
}
</style>
