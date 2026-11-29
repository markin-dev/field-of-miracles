<template>
  <div class="finished-view">
    <section class="finished-view__block">
      <h2 class="finished-view__title">Игра окончена</h2>
      <p class="finished-view__note">Итоги и победитель появятся на шаге 008.</p>
    </section>

    <NewGameButton :dispatch="dispatch" :ask="ask" />
  </div>
</template>

<script setup lang="ts">
import type { GameAction } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import NewGameButton from '@/ui/pult/NewGameButton.vue';

defineProps<{
  dispatch: (action: GameAction) => void;
  ask: (request: ConfirmRequest) => Promise<boolean>;
}>();
</script>

<style scoped>
.finished-view {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  max-width: 1000px;
}

.finished-view__block {
  align-self: stretch;
  padding: 24px;
  background: var(--night-700);
  border: 1px solid var(--night-500);
  border-radius: 16px;
}

.finished-view__title {
  margin: 0;
  font-size: 32px;
}

.finished-view__note {
  margin: 12px 0 0;
  color: var(--text-muted);
}
</style>
