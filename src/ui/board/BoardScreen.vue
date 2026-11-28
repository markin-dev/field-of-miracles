<template>
  <div
    ref="root"
    class="board-screen"
    :class="{ 'board-screen--cursor-hidden': isCursorHidden }"
    @click="enterFullscreen"
  >
    <BoardStage>
      <div class="board-screen__scene" :class="{ 'board-screen__scene--round': state.stage === 'playing' }">
        <BoardRound v-if="state.stage === 'playing'" :state="state" />

        <template v-else-if="state.stage === 'finished'">
          <BoardTitle class="board-screen__title" />
          <p class="board-screen__finished">Игра окончена</p>
        </template>

        <template v-else>
          <BoardTitle :class="{ 'board-screen__title': state.teams.length > 0 }" />
          <BoardTeams v-if="state.teams.length > 0" :teams="state.teams" />
        </template>

        <p v-if="!isFullscreen" class="board-screen__hint">Кликните, чтобы развернуть на весь экран</p>
      </div>
    </BoardStage>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useFullscreen } from '@/ui/composables/useFullscreen';
import { useGame } from '@/ui/composables/useGame';
import { useIdleCursor } from '@/ui/composables/useIdleCursor';
import BoardRound from './BoardRound.vue';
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
  overflow: hidden;
  background:
    radial-gradient(circle at 12% 18%, rgba(255, 255, 255, 0.8) 0 2px, transparent 3px),
    radial-gradient(circle at 78% 12%, rgba(255, 255, 255, 0.7) 0 2px, transparent 3px),
    radial-gradient(circle at 88% 64%, rgba(255, 255, 255, 0.6) 0 2px, transparent 3px),
    radial-gradient(circle at 24% 76%, rgba(255, 255, 255, 0.6) 0 2px, transparent 3px),
    radial-gradient(circle at 55% 8%, rgba(255, 255, 255, 0.5) 0 2px, transparent 3px),
    radial-gradient(ellipse at 50% 35%, #1f3a7a 0%, #0f1f4a 45%, #070e26 100%);
}

/* Раунд сам раскладывает всю сцену (BoardRound) */
.board-screen__scene--round {
  padding: 0;
}

/* Табличка свисает под названием — место под неё */
.board-screen__title {
  margin-bottom: 110px;
}

.board-screen__finished {
  margin: 0;
  font-size: 120px;
  font-weight: 800;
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
