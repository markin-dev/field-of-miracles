<template>
  <ul class="board-team-strip" :class="{ 'board-team-strip--two-rows': hasTwoRows }" aria-label="Очки команд">
    <li
      v-for="team in teams"
      :key="team.id"
      class="board-team-strip__team"
      data-test="team-card"
      :class="{
        'board-team-strip__team--current': team.id === currentTeamId,
        'board-team-strip__team--out': eliminatedTeamIds.includes(team.id) || prizeTeamIds.includes(team.id),
      }"
    >
      <div class="board-team-strip__heading">
        <span v-if="prizeTeamIds.includes(team.id)" class="board-team-strip__status">Приз</span>
        <span v-else-if="eliminatedTeamIds.includes(team.id)" class="board-team-strip__status">Выбыла</span>
        <span v-else-if="team.id === currentTeamId" class="board-team-strip__status">Ход</span>

        <FitText
          class="board-team-strip__name"
          :text="team.name"
          :max-size="44"
          :min-size="32"
          :max-lines="1"
          :line-height="1.12"
        />
      </div>

      <dl class="board-team-strip__scores">
        <dt class="board-team-strip__round">Раунд</dt>
        <dd class="board-team-strip__round">
          <span
            v-if="snowballTargetIds.includes(team.id)"
            class="board-team-strip__snowball-target"
            role="img"
            aria-label="Цель для снежка"
          >❄</span>
          <span class="board-team-strip__round-value">{{ scores[team.id]?.round ?? 0 }}</span>
        </dd>
        <dt>Общий</dt>
        <dd>{{ scores[team.id]?.total ?? 0 }}</dd>
      </dl>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { Team, TeamScore } from '@/game/types';
import FitText from '@/ui/shared/FitText.vue';

withDefaults(
  defineProps<{
    teams: Team[];
    hasTwoRows?: boolean;
    currentTeamId?: string;
    eliminatedTeamIds?: string[];
    scores?: Record<string, TeamScore>;
    prizeTeamIds?: string[];
    snowballTargetIds?: string[];
  }>(),
  {
    hasTwoRows: false,
    currentTeamId: '',
    eliminatedTeamIds: () => [],
    scores: () => ({}),
    prizeTeamIds: () => [],
    snowballTargetIds: () => [],
  },
);
</script>

<style scoped>
.board-team-strip {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.board-team-strip__team {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 10px 20px;
  line-height: 1.15;
  color: #fff8e6;
  background: #1a3761;
  border: 3px solid #6c849d;
  border-radius: 16px;
  transition: background-color 0.4s, border-color 0.3s;
}

.board-team-strip__team::after {
  position: absolute;
  inset: 0;
  content: '';
  pointer-events: none;
  border-radius: inherit;
  box-shadow: 0 0 16px rgba(255, 223, 137, 0.35);
  opacity: 0;
  transition: opacity 0.4s;
}

.board-team-strip__heading {
  display: grid;
  grid-template-areas: 'status' 'name';
  grid-template-rows: 1.15em auto;
  align-items: center;
  font-size: 36px;
}

.board-team-strip__status {
  grid-area: status;
  white-space: nowrap;
  font-weight: 650;
  color: #ffdf89;
}

.board-team-strip__name {
  grid-area: name;
  min-width: 0;
  font-weight: 760;
  overflow-wrap: anywhere;
}

.board-team-strip__scores {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: baseline;
  margin: 4px 0 0;
  font-size: 40px;
  font-variant-numeric: tabular-nums;
}

.board-team-strip__scores dd {
  margin: 0;
  font-weight: 750;
  text-align: right;
  white-space: nowrap;
}

.board-team-strip__round {
  color: #c5e8ff;
}

.board-team-strip__snowball-target {
  margin-inline-end: 0.25em;
}

.board-team-strip__round-value {
  font-size: 54px;
}

.board-team-strip__team--out {
  background: #162b48;
  border-color: #485c72;
}

.board-team-strip__team--out .board-team-strip__name {
  color: #ced6dc;
}

.board-team-strip__team--current {
  background-color: #254879;
  box-shadow: inset 0 5px #ffdf89;
}

.board-team-strip__team--current::after {
  opacity: 1;
}

.board-team-strip--two-rows {
  grid-auto-flow: row;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  row-gap: 8px;
}

.board-team-strip--two-rows .board-team-strip__heading {
  grid-template-areas: 'name status';
  grid-template-rows: auto;
  grid-template-columns: minmax(0, 1fr) auto;
}

.board-team-strip--two-rows .board-team-strip__status {
  margin-inline-start: 14px;
}

.board-team-strip--two-rows .board-team-strip__team {
  padding: 6px 16px 10px;
}

.board-team-strip--two-rows .board-team-strip__scores {
  margin-top: 0;
  line-height: 1.08;
}

@media (prefers-reduced-motion: no-preference) {
  .board-team-strip__team--current {
    animation: team-turn 0.5s ease-out;
  }

  @keyframes team-turn {
    50% { transform: translateY(-8px); }
  }
}
</style>
