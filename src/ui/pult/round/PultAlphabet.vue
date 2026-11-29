<template>
  <div class="pult-alphabet">
    <button
      v-for="letter in ALPHABET"
      :key="letter"
      class="pult-alphabet__letter"
      type="button"
      :disabled="isDisabled || namedLetters.includes(letter)"
      @click="emit('letter', letter)"
    >
      {{ letter }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ALPHABET } from '@/game/round/alphabet';

withDefaults(
  defineProps<{
    namedLetters?: string[];
    isDisabled?: boolean;
  }>(),
  {
    namedLetters: () => [],
    isDisabled: false,
  },
);

const emit = defineEmits<{
  letter: [letter: string];
}>();
</script>

<style scoped>
.pult-alphabet {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 8px;
}

.pult-alphabet__letter {
  height: 52px;
  font: inherit;
  font-size: 24px;
  font-weight: 700;
  color: #1b1b2e;
  cursor: pointer;
  background: #f1e4c6;
  border: none;
  border-radius: 10px;
}

.pult-alphabet__letter:hover:not(:disabled) {
  background: var(--gold);
}

.pult-alphabet__letter:disabled {
  cursor: default;
  color: #5a6a94;
  background: var(--night-600);
}
</style>
