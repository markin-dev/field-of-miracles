<template>
  <section class="questions-panel">
    <h2 class="questions-panel__title">Вопросы</h2>

    <p class="questions-panel__source">{{ sourceLabel }}</p>

    <div class="questions-panel__actions">
      <button class="questions-panel__button questions-panel__button--primary" type="button" @click="chooseFile">
        Загрузить вопросы
      </button>

      <button v-if="questionSet.source.kind === 'file'" class="questions-panel__button" type="button" @click="resetToTest">
        Вернуть тестовые вопросы
      </button>

      <button class="questions-panel__button" type="button" @click="downloadExample">Скачать пример файла</button>

      <button class="questions-panel__button" type="button" @click="isListVisible = !isListVisible">
        {{ isListVisible ? 'Скрыть вопросы' : 'Показать вопросы' }}
      </button>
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
      <li v-for="(question, index) in questionSet.questions" :key="index" class="questions-panel__question">
        <span class="questions-panel__text">{{ question.text }}</span>
        <span class="questions-panel__answer">{{ question.answer }}</span>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { formatQuestionsFile } from '@/game/questions/formatQuestionsFile';
import { parseQuestionsFile, type QuestionFileError } from '@/game/questions/parseQuestionsFile';
import { TEST_QUESTIONS } from '@/game/questions/testQuestions';
import type { QuestionSet } from '@/game/types';
import { downloadTextFile } from '@/platform/files/downloadTextFile';
import { readTextFile } from '@/platform/files/readTextFile';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import { pluralize } from '@/ui/shared/pluralize';

const EXAMPLE_FILE_NAME = 'пример-вопросов.txt';

const props = defineProps<{
  questionSet: QuestionSet;
  ask: (request: ConfirmRequest) => Promise<boolean>;
}>();

const emit = defineEmits<{
  change: [questionSet: QuestionSet];
}>();

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const fileErrors = ref<QuestionFileError[]>([]);
const rejectedFileName = ref('');

// Вопросы скрыты по умолчанию: рядом с пультом могут оказаться игроки (спека 002, Q2)
const isListVisible = ref(false);

const sourceLabel = computed(() => {
  const { source, questions } = props.questionSet;
  const count = questions.length;

  if (source.kind === 'test') {
    return `Тестовые вопросы (${count})`;
  }

  return `Файл «${source.fileName}» (${count} ${pluralize({ count, forms: ['вопрос', 'вопроса', 'вопросов'] })})`;
});

const chooseFile = (): void => fileInput.value?.click();

const confirmReplace = async (newFileName: string): Promise<boolean> => {
  const { source } = props.questionSet;

  // Тестовые вопросы заменяются без вопросов (FR-14)
  if (source.kind === 'test') {
    return true;
  }

  return props.ask({
    message: `Заменить вопросы из «${source.fileName}» вопросами из «${newFileName}»?`,
    confirmLabel: 'Да, заменить',
  });
};

const loadFile = async (event: Event): Promise<void> => {
  if (!(event.target instanceof HTMLInputElement)) {
    return;
  }

  const file = event.target.files?.[0];

  // Сброс, чтобы тот же файл можно было выбрать снова после исправления
  event.target.value = '';

  if (file === undefined) {
    return;
  }

  const result = parseQuestionsFile(await readTextFile(file));

  if (!result.isValid) {
    fileErrors.value = result.errors;
    rejectedFileName.value = file.name;

    return;
  }

  fileErrors.value = [];

  if (await confirmReplace(file.name)) {
    isListVisible.value = false;
    emit('change', { source: { kind: 'file', fileName: file.name }, questions: result.questions });
  }
};

const resetToTest = async (): Promise<void> => {
  const isConfirmed = await props.ask({
    message: 'Вернуть тестовые вопросы? Загруженный файл придётся выбрать заново.',
    confirmLabel: 'Да, вернуть тестовые',
  });

  if (isConfirmed) {
    emit('change', { source: { kind: 'test' }, questions: TEST_QUESTIONS });
  }
};

const downloadExample = (): void => {
  downloadTextFile({ fileName: EXAMPLE_FILE_NAME, text: formatQuestionsFile(TEST_QUESTIONS) });
};
</script>

<style scoped>
.questions-panel__title {
  margin: 0 0 12px;
  font-size: 22px;
}

.questions-panel__source {
  margin: 0 0 16px;
  font-size: 18px;
}

.questions-panel__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.questions-panel__button {
  padding: 10px 16px;
  font: inherit;
  font-size: 16px;
  color: var(--text);
  cursor: pointer;
  background: var(--night-400);
  border: none;
  border-radius: 10px;
}

.questions-panel__button--primary {
  font-weight: 600;
  color: #1a1200;
  background: var(--gold);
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
