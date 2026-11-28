<template>
  <div
    ref="root"
    class="board-screen"
    :class="{ 'board-screen--cursor-hidden': isCursorHidden }"
    @click="enterFullscreen"
  >
    <BoardStage>
      <div class="board-screen__scene">
        <BoardTitle :class="{ 'board-screen__title': hasContent }" />

        <p v-if="isPlaying" class="board-screen__round">Раунд {{ state.currentRound }}</p>
        <BoardTeams v-if="state.teams.length > 0" :teams="state.teams" />

        <p v-if="!isFullscreen" class="board-screen__hint">Кликните, чтобы развернуть на весь экран</p>
      </div>
    </BoardStage>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useFullscreen } from '@/ui/composables/useFullscreen';
import { useGame } from '@/ui/composables/useGame';
import { useIdleCursor } from '@/ui/composables/useIdleCursor';
import BoardStage from './BoardStage.vue';
import BoardTeams from './BoardTeams.vue';
import BoardTitle from './BoardTitle.vue';

const CURSOR_IDLE_MS = 2000;

const root = useTemplateRef<HTMLElement>('root');

// Табло только читает игру: dispatch здесь не используется (спека 002, FR-3)
const game = useGame();
const fullscreen = useFullscreen();
const idleCursor = useIdleCursor({ delayMs: CURSOR_IDLE_MS });
const { state } = game;
const { isFullscreen } = fullscreen;
const { isCursorHidden } = idleCursor;

const isPlaying = computed(() => state.value.stage === 'playing');
const hasContent = computed(() => isPlaying.value || state.value.teams.length > 0);

const enterFullscreen = (): void => {
  if (root.value !== null) {
    fullscreen.enter(root.value);
  }
};

onMounted(() => {
  game.init();
  fullscreen.init();
  idleCursor.init();
});

onBeforeUnmount(() => {
  game.destroy();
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
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 40px 80px 140px;
  background:
    radial-gradient(circle at 12% 18%, rgba(255, 255, 255, 0.8) 0 2px, transparent 3px),
    radial-gradient(circle at 78% 12%, rgba(255, 255, 255, 0.7) 0 2px, transparent 3px),
    radial-gradient(circle at 88% 64%, rgba(255, 255, 255, 0.6) 0 2px, transparent 3px),
    radial-gradient(circle at 24% 76%, rgba(255, 255, 255, 0.6) 0 2px, transparent 3px),
    radial-gradient(circle at 55% 8%, rgba(255, 255, 255, 0.5) 0 2px, transparent 3px),
    radial-gradient(ellipse at 50% 35%, #1f3a7a 0%, #0f1f4a 45%, #070e26 100%);
}

/* Табличка свисает под названием — место под неё */
.board-screen__title {
  margin-bottom: 110px;
}

.board-screen__round {
  margin: 0 0 32px;
  font-size: 88px;
  font-weight: 700;
  color: #f4f6fb;
}

/* NFR-1 шага 001: не меньше 1/20 высоты сцены (54 px) */
.board-screen__hint {
  position: absolute;
  bottom: 48px;
  left: 0;
  width: 100%;
  margin: 0;
  font-size: 54px;
  text-align: center;
  color: rgba(244, 246, 251, 0.7);
}
</style>
