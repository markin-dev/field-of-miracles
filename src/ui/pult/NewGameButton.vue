<template>
  <PultButton icon="restart" variant="danger-outline" size="sm" @click="startNewGame">Новая игра</PultButton>
</template>

<script setup lang="ts">
import type { GameAction } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import PultButton from './PultButton.vue';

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
