<template>
  <div
    ref="rootRef"
    class="board-screen"
    :class="{ 'board-screen--cursor-hidden': isCursorHidden }"
    @click="enterFullscreen"
  >
    <BoardStage>
      <div class="board-screen__scene">
        <BoardTitle />

        <p v-if="!isFullscreen" class="board-screen__hint">Кликните, чтобы развернуть на весь экран</p>
      </div>
    </BoardStage>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useFullscreen } from '@/ui/composables/useFullscreen';
import { useIdleCursor } from '@/ui/composables/useIdleCursor';
import BoardStage from './BoardStage.vue';
import BoardTitle from './BoardTitle.vue';

const CURSOR_IDLE_MS = 2000;

const rootRef = ref<HTMLElement | null>(null);
const fullscreen = useFullscreen();
const idleCursor = useIdleCursor({ delayMs: CURSOR_IDLE_MS });
const { isFullscreen } = fullscreen;
const { isCursorHidden } = idleCursor;

const enterFullscreen = (): void => {
  if (rootRef.value !== null) {
    fullscreen.enter(rootRef.value);
  }
};

onMounted(() => {
  fullscreen.init();
  idleCursor.init();
});

onBeforeUnmount(() => {
  fullscreen.destroy();
  idleCursor.destroy();
});
</script>

<style scoped>
.board-screen {
  position: fixed;
  inset: 0;
}

.board-screen--cursor-hidden {
  cursor: none;
}

/* Заглушка новогоднего фона до шага 010: ночное небо и редкие звёзды */
.board-screen__scene {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background:
    radial-gradient(circle at 12% 18%, rgba(255, 255, 255, 0.8) 0 2px, transparent 3px),
    radial-gradient(circle at 78% 12%, rgba(255, 255, 255, 0.7) 0 2px, transparent 3px),
    radial-gradient(circle at 88% 64%, rgba(255, 255, 255, 0.6) 0 2px, transparent 3px),
    radial-gradient(circle at 24% 76%, rgba(255, 255, 255, 0.6) 0 2px, transparent 3px),
    radial-gradient(circle at 55% 8%, rgba(255, 255, 255, 0.5) 0 2px, transparent 3px),
    radial-gradient(ellipse at 50% 35%, #1f3a7a 0%, #0f1f4a 45%, #070e26 100%);
}

/* NFR-1: не меньше 1/20 высоты сцены (54 px) */
.board-screen__hint {
  position: absolute;
  bottom: 56px;
  left: 0;
  width: 100%;
  margin: 0;
  font-size: 54px;
  text-align: center;
  color: rgba(244, 246, 251, 0.7);
}
</style>
