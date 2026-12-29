<template>
  <section class="extension">
    <h2 class="extension__title">Дополнительные раунды</h2>

    <p v-if="count">Доступно вопросов — <strong>{{ count }}</strong></p>
    <p v-else>Все вопросы сыграны. Чтобы продолжить, загрузите ещё вопросы.</p>

    <QuestionList
      :context="state"
      :questions="questions"
      upload-label="Добавить вопросы"
      @load="append"
      @reading="setReading"
    />

    <p v-if="notice" role="status">{{ notice }}</p>

    <div class="extension__controls">
      <template v-if="count">
        <span>Добавить раундов</span>
        <PultButton aria-label="Уменьшить число раундов" :disabled="additionalRounds <= 1" @click="additionalRounds--">
          −
        </PultButton>
        <strong>{{ additionalRounds }}</strong>
        <PultButton
          data-test="increase"
          aria-label="Увеличить число раундов"
          :disabled="additionalRounds >= count"
          @click="additionalRounds++"
        >
          +
        </PultButton>
        <span>Всего за игру — {{ state.currentRound + additionalRounds }}</span>
      </template>

      <PultButton data-test="extend" icon="play" variant="primary" size="lg" :disabled="!count || isReading" @click="extend">
        Продолжить игру
      </PultButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { GameAction, GameState } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import { useGameExtension } from '@/ui/composables/useGameExtension';
import PultButton from '@/ui/pult/PultButton.vue';
import QuestionList from '@/ui/pult/QuestionList.vue';

const props = defineProps<{
  state: GameState;
  dispatch: (action: GameAction) => void;
  ask: (request: ConfirmRequest) => Promise<boolean>;
}>();

const { questions, count, additionalRounds, isReading, notice, setReading, append, extend } = useGameExtension(props);
</script>

<style scoped>
.extension {
  display: grid;
  gap: 14px;
  font-size: 18px;
  overflow-wrap: anywhere;
}

.extension__title {
  margin: 0;
  font-size: 24px;
}

.extension p {
  margin: 0;
}

.extension strong {
  color: var(--gold);
  font-size: 22px;
}

.extension__controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
</style>
