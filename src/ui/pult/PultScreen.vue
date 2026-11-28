<template>
  <main class="pult-screen">
    <h1 class="pult-screen__title">Пульт ведущего</h1>

    <button class="pult-screen__button" type="button" @click="openBoard">Открыть табло</button>
  </main>
</template>

<script setup lang="ts">
import { openBoardWindow } from '@/platform/screen/openBoardWindow';
import { BOARD_HASH } from '@/ui/shared/getScreen';

const openBoard = (): void => openBoardWindow(new URL(BOARD_HASH, window.location.href).href);
</script>

<style scoped>
.pult-screen {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 24px;
  padding: 32px;
}

.pult-screen__title {
  margin: 0;
  font-size: 32px;
}

.pult-screen__button {
  padding: 16px 32px;
  font: inherit;
  font-size: 22px;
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
