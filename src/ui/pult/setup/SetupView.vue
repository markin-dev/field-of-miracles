<template>
  <div class="setup-view">
    <TeamList
      class="setup-view__block"
      :teams="state.teams"
      :errors="teamErrors"
      @add="dispatch({ type: 'addTeam' })"
      @rename="(teamId, name) => dispatch({ type: 'renameTeam', teamId, name })"
      @remove="removeTeam"
    />

    <QuestionsPanel
      class="setup-view__block"
      :question-set="state.questionSet"
      :ask="ask"
      @change="(questionSet) => dispatch({ type: 'setQuestions', questionSet })"
    />

    <section class="setup-view__block">
      <h2 class="setup-view__title">Раунды</h2>

      <div class="setup-view__rounds">
        <button
          class="setup-view__step"
          type="button"
          :disabled="state.roundCount <= 1"
          @click="dispatch({ type: 'setRoundCount', roundCount: state.roundCount - 1 })"
        >
          −
        </button>

        <span class="setup-view__round-count">{{ state.roundCount }}</span>

        <button
          class="setup-view__step"
          type="button"
          :disabled="state.roundCount >= questionCount"
          @click="dispatch({ type: 'setRoundCount', roundCount: state.roundCount + 1 })"
        >
          +
        </button>

        <span class="setup-view__hint">из {{ questionCount }} {{ questionNoun }}</span>
      </div>
    </section>

    <section class="setup-view__block">
      <button
        class="setup-view__start"
        type="button"
        :disabled="problems.length > 0"
        @click="dispatch({ type: 'startGame', random: createRoundRandom() })"
      >
        Начать игру
      </button>

      <ul v-if="problems.length > 0" class="setup-view__problems">
        <li v-for="problem in problems" :key="problem">{{ problem }}</li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { getStartGameProblems } from '@/game/getStartGameProblems';
import { getTeamNameError } from '@/game/getTeamNameError';
import type { GameAction, GameState, Team } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import { createRoundRandom } from '@/ui/shared/createRoundRandom';
import { pluralize } from '@/ui/shared/pluralize';
import QuestionsPanel from './QuestionsPanel.vue';
import TeamList from './TeamList.vue';

const props = defineProps<{
  state: GameState;
  dispatch: (action: GameAction) => void;
  ask: (request: ConfirmRequest) => Promise<boolean>;
}>();

const problems = computed(() => getStartGameProblems(props.state));
const questionCount = computed(() => props.state.questionSet.questions.length);
const questionNoun = computed(() => pluralize({ count: questionCount.value, forms: ['вопроса', 'вопросов', 'вопросов'] }));

const teamErrors = computed(() =>
  props.state.teams.map(({ id, name }) => getTeamNameError({ name, teamId: id, teams: props.state.teams })),
);

const removeTeam = async (team: Team): Promise<void> => {
  const name = team.name.trim();

  const isConfirmed = await props.ask({
    message: name === '' ? 'Удалить команду без названия?' : `Удалить команду «${name}»?`,
    confirmLabel: 'Да, удалить',
  });

  if (isConfirmed) {
    props.dispatch({ type: 'removeTeam', teamId: team.id });
  }
};
</script>

<style scoped>
.setup-view {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 760px;
}

.setup-view__block {
  padding: 24px;
  background: var(--night-700);
  border: 1px solid var(--night-500);
  border-radius: 16px;
}

.setup-view__title {
  margin: 0 0 16px;
  font-size: 22px;
}

.setup-view__rounds {
  display: flex;
  align-items: center;
  gap: 16px;
}

.setup-view__step {
  width: 48px;
  height: 48px;
  font: inherit;
  font-size: 24px;
  color: var(--text);
  cursor: pointer;
  background: var(--night-400);
  border: none;
  border-radius: 10px;
}

.setup-view__step:disabled {
  cursor: default;
  opacity: 0.4;
}

.setup-view__round-count {
  min-width: 40px;
  font-size: 32px;
  font-weight: 700;
  text-align: center;
}

.setup-view__hint {
  font-size: 16px;
  color: var(--text-muted);
}

.setup-view__start {
  width: 100%;
  padding: 18px;
  font: inherit;
  font-size: 24px;
  font-weight: 700;
  color: #1a1200;
  cursor: pointer;
  background: var(--gold);
  border: none;
  border-radius: 12px;
}

.setup-view__start:disabled {
  cursor: default;
  opacity: 0.4;
}

.setup-view__problems {
  margin: 12px 0 0;
  padding-left: 20px;
  color: #ffb3b8;
}
</style>
