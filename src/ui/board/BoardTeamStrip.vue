<template>
  <ul class="board-team-strip">
    <li
      v-for="team in teams"
      :key="team.id"
      class="board-team-strip__team"
      :class="{
        'board-team-strip__team--current': team.id === currentTeamId,
        'board-team-strip__team--eliminated': eliminatedTeamIds.includes(team.id),
      }"
    >
      {{ team.name }}
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { Team } from '@/game/types';

withDefaults(
  defineProps<{
    teams: Team[];
    // Пусто — никто не ходит (раунд окончен)
    currentTeamId?: string;
    eliminatedTeamIds?: string[];
  }>(),
  {
    currentTeamId: '',
    eliminatedTeamIds: () => [],
  },
);
</script>

<style scoped>
.board-team-strip {
  display: flex;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* До 6 команд в ряд; названия не меньше 54 px, длинные — в две строки */
.board-team-strip__team {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 10px 14px;
  font-size: 54px;
  font-weight: 700;
  line-height: 1.05;
  color: #fff7e0;
  text-align: center;
  overflow-wrap: anywhere;
  background: rgba(255, 255, 255, 0.08);
  border: 3px solid rgba(255, 215, 94, 0.35);
  border-radius: 20px;
}

.board-team-strip__team--current {
  color: #1a1200;
  background: #ffd75e;
  border-color: #fff3c4;
  box-shadow: 0 0 40px rgba(255, 215, 94, 0.6);
}

.board-team-strip__team--eliminated {
  text-decoration: line-through;
  opacity: 0.35;
}
</style>
