<template>
  <div>
    <div class="questions-panel__actions">
      <PultButton icon="upload" variant="primary" size="sm" :disabled="isReading" @click="chooseFile">
        {{ isReading ? 'Чтение файла…' : uploadLabel }}
      </PultButton>

      <slot />

      <PultButton
        :disabled="questions.length === 0"
        :icon="isListVisible ? 'eyeOff' : 'eye'"
        size="sm"
        data-test="toggle-questions"
        @click="isListVisible = !isListVisible"
      >
        {{ isListVisible ? 'Скрыть вопросы' : 'Показать вопросы' }}
      </PultButton>
    </div>

    <input ref="fileInput" class="questions-panel__file" type="file" accept=".txt,text/plain" @change="loadFile" />

    <div v-if="fileErrors.length > 0" class="questions-panel__errors">
      <p class="questions-panel__errors-title">Файл «{{ rejectedFileName }}» не загружен — исправьте ошибки и загрузите снова:</p>

      <ul class="questions-panel__errors-list">
        <li v-for="error in fileErrors" :key="`${error.blockNumber}-${error.message}`">
          <template v-if="error.blockNumber > 0">Блок {{ error.blockNumber }} («{{ error.preview }}»): </template>
          {{ error.message }}
        </li>
      </ul>
    </div>

    <ol v-if="isListVisible" class="questions-panel__list">
      <li v-for="(question, index) in questions" :key="index" class="questions-panel__question" data-test="question">
        <span class="questions-panel__text">{{ question.text }}</span>
        <span class="questions-panel__answer">{{ question.answer }}</span>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import type { GameState, Question, QuestionSet } from '@/game/types';
import { useQuestionFile } from '@/ui/composables/useQuestionFile';
import PultButton from './PultButton.vue';

const props = withDefaults(defineProps<{
  questions: Question[];
  context: GameState | QuestionSet;
  uploadLabel?: string;
}>(), {
  questions: () => [],
  uploadLabel: 'Загрузить вопросы',
});

const emit = defineEmits<{
  load: [questions: Question[], fileName: string];
  reading: [isReading: boolean];
}>();

const { fileErrors, rejectedFileName, isListVisible, isReading, chooseFile, loadFile } = useQuestionFile({
  context: () => props.context,
  onLoad: (questions, fileName) => emit('load', questions, fileName),
  onReading: (isReading) => emit('reading', isReading),
});
</script>

<style scoped>
.questions-panel__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.questions-panel__file {
  display: none;
}

.questions-panel__errors {
  margin-top: 16px;
  padding: 16px;
  color: #ffd2d5;
  background: #3a1520;
  border: 1px solid #7a2a3a;
  border-radius: 10px;
}

.questions-panel__errors-title {
  margin: 0 0 8px;
  font-weight: 600;
}

.questions-panel__errors-list {
  margin: 0;
  padding-left: 20px;
  line-height: 1.5;
}

.questions-panel__list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 16px 0 0;
  padding-left: 24px;
}

.questions-panel__question {
  line-height: 1.4;
}

.questions-panel__text {
  white-space: pre-line;
}

.questions-panel__answer {
  margin-left: 12px;
  font-weight: 700;
  color: var(--gold);
}
</style>
