<template>
  <ul class="board-team-strip">
    <li
      v-for="team in teams"
      :key="team.id"
      class="board-team-strip__team"
      data-test="team-card"
      :class="{
        'board-team-strip__team--current': team.id === currentTeamId,
        'board-team-strip__team--eliminated': eliminatedTeamIds.includes(team.id),
        'board-team-strip__team--prize': prizeTeamIds.includes(team.id),
      }"
    >
      <FitText
        class="board-team-strip__name"
        :text="team.name"
        :max-size="TEXT_MAX_SIZE"
        :min-size="TEXT_MIN_SIZE"
        :max-lines="2"
        :line-height="LINE_HEIGHT"
      />


      <span class="board-team-strip__total">{{ scores[team.id]?.total ?? 0 }}</span>

      <!-- Забрала приз — вместо очков раунда (спека 006, FR-14) -->
      <span v-if="prizeTeamIds.includes(team.id)" class="board-team-strip__round" data-test="team-prize">Приз!</span>

      <FitText
        v-else
        class="board-team-strip__round"
        :class="{ 'board-team-strip__round--empty': (scores[team.id]?.round ?? 0) === 0 }"
        :text="`+${scores[team.id]?.round ?? 0} в раунде`"
        :max-size="TEXT_MAX_SIZE"
        :min-size="TEXT_MIN_SIZE"
        :max-lines="1"
        :line-height="LINE_HEIGHT"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { Team, TeamScore } from '@/game/types';
import FitText from '@/ui/shared/FitText.vue';

// Название и очки раунда — 54 px, а если не помещаются, меньше, но не мельче 36 px (спека 005, FR-16a)
const TEXT_MAX_SIZE = 54;
const TEXT_MIN_SIZE = 36;
const LINE_HEIGHT = 1.05;

withDefaults(
  defineProps<{
    teams: Team[];
    // Пусто — никто не ходит (раунд окончен)
    currentTeamId?: string;
    eliminatedTeamIds?: string[];
    scores?: Record<string, TeamScore>;
    // Забрали приз в этом раунде
    prizeTeamIds?: string[];
  }>(),
  {
    currentTeamId: '',
    eliminatedTeamIds: () => [],
    scores: () => ({}),
    prizeTeamIds: () => [],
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
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 8px;
  color: #fff7e0;
  text-align: center;
  /* Синие с золотой каймой (спека 010, FR-8) */
  background-color: rgba(38, 86, 176, 0.6);
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 45%);
  border: 3px solid rgba(255, 215, 94, 0.55);
  border-radius: 20px;
  transition:
    background-color 0.4s,
    color 0.4s,
    border-color 0.4s,
    opacity 0.4s;
}

/* Свечение ходящей — прозрачностью слоя, а не анимацией тени: так дешевле (specs/010-new-year-look/plan.md) */
.board-team-strip__team::after {
  position: absolute;
  inset: -4px;
  content: '';
  pointer-events: none;
  border-radius: 24px;
  box-shadow: 0 0 48px 10px rgba(255, 215, 94, 0.7);
  opacity: 0;
  transition: opacity 0.4s;
}

.board-team-strip__name {
  font-weight: 700;
}

.board-team-strip__total {
  font-size: 72px;
  font-weight: 900;
  line-height: 1.05;
}

/* «Приз!» — обычный текст 54 px, очки раунда — FitText */
.board-team-strip__round {
  font-size: 54px;
  font-weight: 700;
  line-height: 1.05;
  color: var(--gold);
}

.board-team-strip__round--empty {
  visibility: hidden;
}

/* Смена хода: свечение переходит, новая карточка коротко подпрыгивает (спека 010, FR-9) */
.board-team-strip__team--current {
  color: #1a1200;
  background-color: var(--gold);
  border-color: var(--gold-light);
  animation: board-team-strip-hop 0.5s ease-out;
}

.board-team-strip__team--current::after {
  opacity: 1;
}

.board-team-strip__team--current .board-team-strip__round {
  color: var(--red-dark);
}

.board-team-strip__team--eliminated {
  text-decoration: line-through;
  opacity: 0.35;
}

/* Забрала приз — вышла из раунда, но не проиграла: приглушена без зачёркивания (спека 006, FR-14) */
.board-team-strip__team--prize {
  text-decoration: none;
}

@keyframes board-team-strip-hop {
  0%,
  100% {
    transform: translateY(0);
  }

  40% {
    transform: translateY(-16px);
  }

  70% {
    transform: translateY(3px);
  }
}
</style>
