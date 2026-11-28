<template>
  <button class="new-game-button" type="button" @click="startNewGame">Новая игра</button>
</template>

<script setup lang="ts">
import type { GameAction } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';

const props = defineProps<{
  dispatch: (action: GameAction) => void;
  ask: (request: ConfirmRequest) => Promise<boolean>;
}>();

const startNewGame = async (): Promise<void> => {
  const isConfirmed = await props.ask({
    message: 'Текущая игра будет потеряна.\nКоманды, вопросы и число раундов останутся.',
    confirmLabel: 'Да, начать новую игру',
  });

  if (isConfirmed) {
    props.dispatch({ type: 'newGame' });
  }
};
</script>

<style scoped>
.new-game-button {
  padding: 12px 20px;
  font: inherit;
  font-size: 16px;
  color: #ffb3b8;
  cursor: pointer;
  background: transparent;
  border: 1px solid #5a2a3a;
  border-radius: 10px;
}
</style>
