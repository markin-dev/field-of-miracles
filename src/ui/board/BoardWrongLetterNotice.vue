<template>
  <div
    class="board-wrong-letter-notice"
    role="alert"
    :aria-label="message"
    data-test="wrong-letter-notice"
  >
    <p class="board-wrong-letter-notice__text">{{ message }}</p>
  </div>
</template>

<script setup lang="ts">
import { GAME_CONFIG } from '@/game/config';

withDefaults(defineProps<{ message?: string }>(), { message: GAME_CONFIG.wrongLetterMessages[0] });
</script>

<style scoped>
/* На весь экран поверх всей сцены, включая гирлянду и барабан (спека 013, FR-2, NFR-1) */
.board-wrong-letter-notice {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px 48px;
  background: radial-gradient(circle at 50% 45%, var(--red-dark), var(--night-950) 75%);
}

.board-wrong-letter-notice__text {
  text-wrap: balance;
  margin: 0;
  font-size: 160px;
  font-weight: 900;
  line-height: 1.02;
  color: var(--gold-light);
  text-align: center;
  text-shadow: 0 10px 40px rgba(0, 0, 0, 0.6);
}
</style>
