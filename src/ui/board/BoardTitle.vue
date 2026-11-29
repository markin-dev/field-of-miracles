<template>
  <div class="board-title" :class="{ 'board-title--compact': isCompact }">
    <h1 class="board-title__name">{{ GAME_TITLE }}</h1>

    <div class="board-title__plaque">
      <span class="board-title__nail board-title__nail--left" />
      {{ GAME_EDITION }}
      <span class="board-title__nail board-title__nail--right" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { GAME_EDITION, GAME_TITLE } from '@/ui/shared/branding';

withDefaults(
  defineProps<{
    // Во время раунда — маленькое название в углу (спека 003, Q3)
    isCompact?: boolean;
  }>(),
  {
    isCompact: false,
  },
);
</script>

<style scoped>
.board-title {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-end;
}

/* NFR-1: не меньше 1/8 высоты сцены (135 px) */
.board-title__name {
  margin: 0;
  font-size: 176px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: 2px;
  color: #ffd75e;
  text-shadow:
    0 6px 0 #b8860b,
    0 14px 40px rgba(0, 0, 0, 0.6),
    0 0 60px rgba(255, 215, 94, 0.35);
}

/*
 * Табличка «прибита» наискосок к правому нижнему углу названия; NFR-1: не меньше 54 px.
 * Она в потоке под названием и поворачивается вокруг своего правого верхнего угла:
 * касается только угла названия, а левый край уходит вниз — на буквы не наезжает
 * при любой длине названия и любом масштабе окна.
 */
.board-title__plaque {
  position: relative;
  margin: -24px -60px 0 0;
  padding: 14px 64px;
  font-size: 58px;
  font-weight: 700;
  color: #fff3dc;
  white-space: nowrap;
  background: linear-gradient(180deg, #a8693a 0%, #8a5229 55%, #6e3f1d 100%);
  border: 4px solid #4e2b12;
  border-radius: 10px;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.25),
    0 12px 24px rgba(0, 0, 0, 0.55);
  text-shadow: 0 3px 0 rgba(0, 0, 0, 0.45);
  transform: rotate(-6deg);
  transform-origin: 100% 0;
}

.board-title__nail {
  position: absolute;
  top: 50%;
  width: 22px;
  height: 22px;
  margin-top: -11px;
  background: radial-gradient(circle at 35% 35%, #f1f1f1 0%, #9a9a9a 45%, #4a4a4a 100%);
  border-radius: 50%;
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.6);
}

.board-title__nail--left {
  left: 20px;
}

.board-title__nail--right {
  right: 20px;
}

.board-title--compact .board-title__name {
  font-size: 88px;
  letter-spacing: 1px;
  text-shadow:
    0 4px 0 #b8860b,
    0 8px 20px rgba(0, 0, 0, 0.6);
}

/* Табличка остаётся не мельче 54 px — самый мелкий текст табло (docs/product.md) */
.board-title--compact .board-title__plaque {
  margin: -14px -40px 0 0;
  padding: 6px 32px;
  font-size: 54px;
  border-width: 3px;
}

.board-title--compact .board-title__nail {
  width: 14px;
  height: 14px;
  margin-top: -7px;
}

.board-title--compact .board-title__nail--left {
  left: 12px;
}

.board-title--compact .board-title__nail--right {
  right: 12px;
}
</style>
