<template>
  <ul class="board-teams">
    <li v-for="team in teams" :key="team.id" class="board-teams__card" :class="{ 'board-teams__card--empty': team.name.trim() === '' }">
      <FitText
        :text="team.name.trim() === '' ? '…' : team.name.trim()"
        :max-size="TEXT_MAX_SIZE"
        :min-size="TEXT_MIN_SIZE"
        :max-lines="2"
        :line-height="1.15"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { Team } from '@/game/types';
import FitText from '@/ui/shared/FitText.vue';

// Как в карточках раунда: если длинное название не помещается — меньше, но не мельче 36 px (спека 005, FR-16a)
const TEXT_MAX_SIZE = 56;
const TEXT_MIN_SIZE = 36;

defineProps<{
  teams: Team[];
}>();
</script>

<style scoped>
/* До 6 команд — сетка 3 × 2; названия подбирают размер и переносятся по словам (спека 005, FR-16a) */
.board-teams {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 32px;
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.board-teams__card {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 140px;
  padding: 20px 24px;
  font-size: 56px;
  font-weight: 700;
  line-height: 1.15;
  color: #fff7e0;
  text-align: center;
  /* Как карточки команд в раунде: синие с золотой каймой (спека 010, FR-8) */
  background-color: rgba(38, 86, 176, 0.6);
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 45%);
  border: 3px solid rgba(255, 215, 94, 0.6);
  border-radius: 24px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
}

.board-teams__card--empty {
  color: rgba(255, 247, 224, 0.4);
}
</style>
