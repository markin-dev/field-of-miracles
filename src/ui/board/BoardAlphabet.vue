<template>
  <ul class="board-alphabet">
    <li
      v-for="letter in ALPHABET"
      :key="letter"
      class="board-alphabet__letter"
      :class="{ 'board-alphabet__letter--named': namedLetters.includes(letter) }"
    >
      {{ letter }}
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ALPHABET } from '@/game/round/alphabet';

withDefaults(
  defineProps<{
    namedLetters?: string[];
  }>(),
  {
    namedLetters: () => [],
  },
);
</script>

<style scoped>
/* 32 буквы по 54 px в одну строку; названные приглушены (спека 003, Q4) */
.board-alphabet {
  display: flex;
  justify-content: center;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.board-alphabet__letter {
  width: 56px;
  font-size: 54px;
  font-weight: 700;
  line-height: 1.2;
  color: #fff7e0;
  text-align: center;
}

.board-alphabet__letter--named {
  opacity: 0.18;
}
</style>
