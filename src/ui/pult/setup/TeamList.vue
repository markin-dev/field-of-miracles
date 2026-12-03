<template>
  <section class="team-list">
    <h2 class="team-list__title">Команды</h2>

    <ol v-if="teams.length > 0" ref="list" class="team-list__items">
      <li v-for="(team, index) in teams" :key="team.id" class="team-list__item">
        <span class="team-list__number">{{ index + 1 }}</span>

        <div class="team-list__field">
          <input
            class="team-list__input"
            :class="{ 'team-list__input--invalid': errors[index] !== null }"
            :value="team.name"
            placeholder="Название команды"
            @input="rename(team.id, $event)"
          />

          <p v-if="errors[index] !== null" class="team-list__error">{{ errors[index] }}</p>
        </div>

        <PultButton icon="trash" size="sm" variant="danger-outline" @click="emit('remove', team)">Удалить</PultButton>
      </li>
    </ol>

    <PultButton icon="plus" size="sm" variant="primary" :disabled="!isAddAllowed" @click="emit('add')">
      Добавить команду
    </PultButton>
    <p v-if="!isAddAllowed" class="team-list__hint">Больше {{ GAME_CONFIG.maxTeams }} команд не поместится на табло</p>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { GAME_CONFIG } from '@/game/config';
import type { Team } from '@/game/types';
import PultButton from '@/ui/pult/PultButton.vue';

const props = defineProps<{
  teams: Team[];
  errors: (string | null)[];
}>();

const emit = defineEmits<{
  add: [];
  rename: [teamId: string, name: string];
  remove: [team: Team];
}>();

const list = useTemplateRef<HTMLOListElement>('list');
const isAddAllowed = computed(() => props.teams.length < GAME_CONFIG.maxTeams);

const rename = (teamId: string, event: Event): void => {
  if (event.target instanceof HTMLInputElement) {
    emit('rename', teamId, event.target.value);
  }
};

// FR-4: курсор сразу в поле новой команды. Порядок ссылок v-for не гарантирован, поэтому ищем последнее поле в списке
watch(
  () => props.teams.length,
  async (count, previousCount) => {
    if (count > previousCount) {
      await nextTick();
      list.value?.querySelector<HTMLInputElement>('li:last-child input')?.focus();
    }
  },
);
</script>

<style scoped>
.team-list__title {
  margin: 0 0 16px;
  font-size: 22px;
}

.team-list__items {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}

.team-list__item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.team-list__number {
  width: 28px;
  padding-top: 12px;
  font-size: 18px;
  color: var(--text-muted);
  text-align: right;
}

.team-list__field {
  flex: 1;
}

.team-list__input {
  width: 100%;
  padding: 10px 14px;
  font: inherit;
  font-size: 18px;
  color: var(--text);
  background: #0f1c3d;
  border: 2px solid var(--night-400);
  border-radius: 10px;
}

.team-list__input:focus {
  border-color: var(--gold);
  outline: none;
}

.team-list__input--invalid {
  border-color: #e0525c;
}

.team-list__error {
  margin: 6px 0 0;
  font-size: 14px;
  color: #ff8a92;
}

.team-list__hint {
  margin: 8px 0 0;
  font-size: 14px;
  color: var(--text-muted);
}
</style>
