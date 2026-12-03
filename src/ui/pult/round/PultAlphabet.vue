<template>
  <div class="pult-alphabet">
    <PultButton
      v-for="letter in ALPHABET"
      :key="letter"
      class="pult-alphabet__letter"
      variant="key"
      size="xl"
      :disabled="isDisabled || namedLetters.includes(letter)"
      @click="emit('letter', letter)"
    >
      {{ letter }}
    </PultButton>
  </div>
</template>

<script setup lang="ts">
import { ALPHABET } from '@/game/round/alphabet';
import PultButton from '@/ui/pult/PultButton.vue';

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
}
</style>
