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
      <span class="board-team-strip__name">{{ team.name }}</span>
      <span class="board-team-strip__total">{{ scores[team.id]?.total ?? 0 }}</span>

      <span class="board-team-strip__round" :class="{ 'board-team-strip__round--empty': (scores[team.id]?.round ?? 0) === 0 }">
        +{{ scores[team.id]?.round ?? 0 }} в раунде
      </span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { Team, TeamScore } from '@/game/types';

withDefaults(
  defineProps<{
    teams: Team[];
    // Пусто — никто не ходит (раунд окончен)
    currentTeamId?: string;
    eliminatedTeamIds?: string[];
    scores?: Record<string, TeamScore>;
  }>(),
  {
    currentTeamId: '',
    eliminatedTeamIds: () => [],
    scores: () => ({}),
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

/* До 6 команд в ряд; всё не меньше 54 px, длинные названия — в две строки (спека 005, NFR-1) */
.board-team-strip__team {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 8px 14px;
  color: #fff7e0;
  text-align: center;
  background: rgba(255, 255, 255, 0.08);
  border: 3px solid rgba(255, 215, 94, 0.35);
  border-radius: 20px;
}

.board-team-strip__name {
  font-size: 54px;
  font-weight: 700;
  line-height: 1.05;
  overflow-wrap: anywhere;
}

.board-team-strip__total {
  font-size: 72px;
  font-weight: 900;
  line-height: 1.05;
}

.board-team-strip__round {
  font-size: 54px;
  font-weight: 700;
  line-height: 1.05;
  color: #ffd75e;
}

.board-team-strip__round--empty {
  visibility: hidden;
}

.board-team-strip__team--current {
  color: #1a1200;
  background: #ffd75e;
  border-color: #fff3c4;
  box-shadow: 0 0 40px rgba(255, 215, 94, 0.6);
}

.board-team-strip__team--current .board-team-strip__round {
  color: #8a1c24;
}

.board-team-strip__team--eliminated {
  text-decoration: line-through;
  opacity: 0.35;
}
</style>
