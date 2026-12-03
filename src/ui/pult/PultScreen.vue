<template>
  <main class="pult-screen">
    <div class="pult-screen__garland">
      <Garland :count="GARLAND_BULBS" />
    </div>

    <header class="pult-screen__header">
      <h1 class="pult-screen__title">Пульт ведущего</h1>

      <div class="pult-screen__tools">
        <!-- Настройка табло, а не ход игры: подтверждение и отмена не нужны (спека 009, FR-9…FR-11) -->
        <button class="pult-screen__secondary" type="button" @click="soundSettings.toggleMuted">
          {{ isMuted ? '🔇 Без звука' : '🔊 Звук' }}
        </button>

        <button class="pult-screen__secondary" type="button" :disabled="isMuted" @click="soundSettings.requestPreview('jingle')">
          Проверить звук
        </button>

        <button class="pult-screen__secondary" type="button" @click="soundSettings.requestStop">Остановить звуки</button>

        <button
          v-if="state.stage !== 'setup'"
          class="pult-screen__secondary"
          type="button"
          :disabled="!canUndo"
          title="Ctrl+Z"
          @click="undo"
        >
          Отменить
        </button>

        <button class="pult-screen__button" type="button" @click="openBoard">Открыть табло</button>
      </div>
    </header>

    <!-- Админская панель — только по метке ?debug (спека 007) -->
    <DebugPanel
      v-if="isDebug"
      class="pult-screen__debug"
      :state="state"
      :dispatch="dispatch"
      :ask="ask"
      :settings="debugSettings.settings.value"
      :update="debugSettings.update"
      :is-muted="isMuted"
      :request-preview="soundSettings.requestPreview"
    />

    <SetupView v-if="state.stage === 'setup'" :state="state" :dispatch="dispatch" :ask="ask" />

    <RoundView
      v-else-if="state.stage === 'playing'"
      :state="state"
      :dispatch="dispatch"
      :ask="ask"
      :is-keyboard-paused="request !== null"
      :wheel-speed="debugSettings.settings.value.isFast ? DEBUG_SPEED : 1"
    />

    <FinishedView v-else :state="state" :dispatch="dispatch" :ask="ask" />

    <ConfirmDialog v-if="request !== null" :request="request" @confirm="confirm" @cancel="cancel" />
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { openBoardWindow } from '@/platform/screen/openBoardWindow';
import { useConfirm } from '@/ui/composables/useConfirm';
import { DEBUG_SPEED, useDebugSettings } from '@/ui/composables/useDebugSettings';
import { useGame } from '@/ui/composables/useGame';
import { useSoundSettings } from '@/ui/composables/useSoundSettings';
import { useUndoKey } from '@/ui/composables/useUndoKey';
import Garland from '@/ui/shared/Garland.vue';
import { BOARD_HASH } from '@/ui/shared/getScreen';
import { isDebugMode } from '@/ui/shared/isDebugMode';
import ConfirmDialog from './ConfirmDialog.vue';
import DebugPanel from './debug/DebugPanel.vue';
import FinishedView from './finished/FinishedView.vue';
import RoundView from './round/RoundView.vue';
import SetupView from './setup/SetupView.vue';

// Неподвижная гирлянда-полоска: на пульте ничего не мигает (спека 010, FR-12)
const GARLAND_BULBS = 24;

// Метка проверяется один раз при открытии пульта (спека 007, Q1)
const isDebug = isDebugMode(window.location.search);

const { state, canUndo, dispatch, undo, init, destroy } = useGame();
const debugSettings = useDebugSettings();
const soundSettings = useSoundSettings();
const isMuted = computed(() => soundSettings.settings.value.isMuted);
const { request, ask, confirm, cancel } = useConfirm();

const openBoard = (): void => openBoardWindow(new URL(BOARD_HASH, window.location.href).href);

// Отмена — только во время игры; в подготовке опечатки правятся в полях (спека 005, Q4)
const undoKey = useUndoKey({ onUndo: undo, isPaused: () => state.value.stage === 'setup' || request.value !== null });

onMounted(() => {
  init();
  debugSettings.init();
  soundSettings.init();

  // Обычный запуск выключает отладку табло, чтобы она не осталась к празднику (спека 007, FR-13)
  if (!isDebug) {
    debugSettings.reset();
  }

  undoKey.init();
});

onBeforeUnmount(() => {
  destroy();
  debugSettings.destroy();
  soundSettings.destroy();
  undoKey.destroy();
});
</script>

<style scoped>
.pult-screen {
  min-height: 100%;
  padding: 32px;
}

/* Во всю ширину окна, поверх отступов пульта */
.pult-screen__garland {
  --garland-height: 30px;

  margin: -32px -32px 12px;
}

.pult-screen__debug {
  margin-bottom: 16px;
}

.pult-screen__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  max-width: 1000px;
  margin-bottom: 24px;
}

.pult-screen__title {
  margin: 0;
  font-size: 32px;
}

.pult-screen__tools {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.pult-screen__secondary {
  padding: 12px 20px;
  font: inherit;
  font-size: 18px;
  font-weight: 600;
  color: var(--text);
  cursor: pointer;
  background: var(--night-400);
  border: none;
  border-radius: 12px;
}

.pult-screen__secondary:disabled {
  cursor: default;
  opacity: 0.4;
}

.pult-screen__button {
  padding: 12px 24px;
  font: inherit;
  font-size: 18px;
  font-weight: 600;
  color: #1a1200;
  cursor: pointer;
  background: var(--gold);
  border: none;
  border-radius: 12px;
}

.pult-screen__button:hover {
  background: var(--gold-light);
}
</style>
