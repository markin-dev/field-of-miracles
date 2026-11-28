<template>
  <div class="game-view">
    <section class="game-view__block">
      <h2 class="game-view__round">Раунд {{ state.currentRound }} из {{ state.roundCount }}</h2>

      <ol class="game-view__teams">
        <li v-for="team in state.teams" :key="team.id">{{ team.name }}</li>
      </ol>

      <p class="game-view__note">Сам раунд появится на следующем шаге разработки.</p>
    </section>

    <button class="game-view__new-game" type="button" @click="startNewGame">Новая игра</button>
  </div>
</template>

<script setup lang="ts">
import type { GameAction, GameState } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';

const props = defineProps<{
  state: GameState;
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
.game-view {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  max-width: 760px;
}

.game-view__block {
  align-self: stretch;
  padding: 24px;
  background: #121f42;
  border: 1px solid #22356b;
  border-radius: 16px;
}

.game-view__round {
  margin: 0 0 16px;
  font-size: 28px;
}

.game-view__teams {
  margin: 0;
  padding-left: 24px;
  font-size: 18px;
  line-height: 1.6;
}

.game-view__note {
  margin: 16px 0 0;
  color: #8fa3d6;
}

.game-view__new-game {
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
