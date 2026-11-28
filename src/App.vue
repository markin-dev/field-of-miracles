<template>
  <BoardScreen v-if="screen === 'board'" />
  <PultScreen v-else />
</template>

<script setup lang="ts">
import BoardScreen from './ui/board/BoardScreen.vue';
import PultScreen from './ui/pult/PultScreen.vue';
import { getScreen } from './ui/shared/getScreen';

// Экран выбирается один раз: пульт и табло живут в разных окнах и внутри окна не переключаются
const screen = getScreen(window.location.hash);
</script>
