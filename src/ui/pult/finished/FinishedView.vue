<template>
  <div class="finished-view">
    <section class="finished-view__block">
      <h2 class="finished-view__title">Итоги игры</h2>
      <p class="finished-view__winner">{{ winnerText }}</p>

      <!-- Ведущий видит все места сразу, табло — по мере объявления (спека 008, FR-7, Q5) -->
      <ol class="finished-view__list">
        <li
          v-for="row in rows"
          :key="row.teamId"
          class="finished-view__row"
          :class="{ 'finished-view__row--winner': row.place === 1 }"
          data-test="finished-row"
        >
          <span class="finished-view__place">{{ row.place }}</span>
          <span class="finished-view__name">{{ row.name }}</span>
          <span class="finished-view__total">{{ row.total }}</span>
          <span class="finished-view__status">{{ row.isRevealed ? 'на табло' : 'скрыто' }}</span>
        </li>
      </ol>

      <PultButton v-if="nextLabel !== ''" icon="trophy" variant="primary" size="lg" @click="dispatch({ type: 'revealNextPlace' })">
        {{ nextLabel }}
      </PultButton>
    </section>

    <ExtendGamePanel
      v-if="isExtensionAllowed(state)"
      class="finished-view__block"
      :state="state"
      :dispatch="dispatch"
      :ask="ask"
    />

    <NewGameButton :dispatch="dispatch" :ask="ask" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { getPlaceGroups, isPlaceRevealed } from '@/game/finish/getPlaceGroups';
import { getStandings } from '@/game/finish/getStandings';
import { isExtensionAllowed } from '@/game/finish/isExtensionAllowed';
import type { GameAction, GameState } from '@/game/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import NewGameButton from '@/ui/pult/NewGameButton.vue';
import PultButton from '@/ui/pult/PultButton.vue';
import ExtendGamePanel from './ExtendGamePanel.vue';

const props = defineProps<{
  state: GameState;
  dispatch: (action: GameAction) => void;
  ask: (request: ConfirmRequest) => Promise<boolean>;
}>();

const groups = computed(() => getPlaceGroups(getStandings({ teams: props.state.teams, scores: props.state.scores })));

const rows = computed(() =>
  groups.value.flatMap(({ place, standings }, groupIndex) =>
    standings.map(({ teamId, total }) => ({
      teamId,
      place,
      total,
      name: props.state.teams.find(({ id }) => id === teamId)?.name ?? '',
      isRevealed: isPlaceRevealed({
        groupIndex,
        groupCount: groups.value.length,
        revealedPlaceCount: props.state.revealedPlaceCount,
      }),
    })),
  ),
);

const winnerText = computed(() => {
  const names = rows.value.filter(({ place }) => place === 1).map(({ name }) => `«${name}»`);

  return names.length === 1 ? `Победитель: ${names[0]}` : `Победители: ${names.join(', ')}`;
});

// Следующая группа снизу; последняя — первое место (спека 008, FR-4, FR-7)
const nextLabel = computed(() => {
  const nextIndex = groups.value.length - props.state.revealedPlaceCount - 1;
  const nextGroup = groups.value[nextIndex];

  if (nextGroup === undefined) {
    return '';
  }

  if (nextIndex === 0) {
    return nextGroup.standings.length > 1 ? 'Объявить победителей' : 'Объявить победителя';
  }

  return `Открыть ${nextGroup.place}-е место`;
});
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

.finished-view__winner {
  margin: 8px 0 16px;
  font-size: 22px;
  font-weight: 700;
  color: var(--gold);
}

.finished-view__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0 0 20px;
  padding: 0;
  list-style: none;
}

.finished-view__row {
  display: grid;
  grid-template-columns: 48px 1fr 120px 110px;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  font-size: 20px;
  background: var(--night-600);
  border-radius: 10px;
}

.finished-view__row--winner {
  color: #1a1200;
  font-weight: 700;
  background: var(--gold);
}

.finished-view__place {
  font-weight: 800;
  text-align: center;
}

.finished-view__total {
  font-weight: 700;
  text-align: right;
}

.finished-view__status {
  font-size: 14px;
  text-align: right;
  opacity: 0.7;
}
</style>
