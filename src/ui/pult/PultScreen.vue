<template>
  <main class="pult-screen">
    <header class="pult-screen__header">
      <h1 class="pult-screen__title">Пульт ведущего</h1>
      <button class="pult-screen__button" type="button" @click="openBoard">Открыть табло</button>
    </header>

    <SetupView v-if="state.stage === 'setup'" :state="state" :dispatch="dispatch" :ask="ask" />
    <GameView v-else :state="state" :dispatch="dispatch" :ask="ask" />

    <ConfirmDialog v-if="request !== null" :request="request" @confirm="confirm" @cancel="cancel" />
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { openBoardWindow } from '@/platform/screen/openBoardWindow';
import { useConfirm } from '@/ui/composables/useConfirm';
import { useGame } from '@/ui/composables/useGame';
import { BOARD_HASH } from '@/ui/shared/getScreen';
import ConfirmDialog from './ConfirmDialog.vue';
import GameView from './game/GameView.vue';
import SetupView from './setup/SetupView.vue';

const { state, dispatch, init, destroy } = useGame();
const { request, ask, confirm, cancel } = useConfirm();

const openBoard = (): void => openBoardWindow(new URL(BOARD_HASH, window.location.href).href);

onMounted(init);
onBeforeUnmount(destroy);
</script>

<style scoped>
.pult-screen {
  min-height: 100%;
  padding: 32px;
}

.pult-screen__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  max-width: 760px;
  margin-bottom: 24px;
}

.pult-screen__title {
  margin: 0;
  font-size: 32px;
}

.pult-screen__button {
  padding: 12px 24px;
  font: inherit;
  font-size: 18px;
  font-weight: 600;
  color: #1a1200;
  cursor: pointer;
  background: #ffd75e;
  border: none;
  border-radius: 12px;
}

.pult-screen__button:hover {
  background: #ffe48f;
}
</style>
