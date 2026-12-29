<template>
  <section class="questions-panel">
    <h2 class="questions-panel__title">Вопросы</h2>

    <p class="questions-panel__source">{{ sourceLabel }}</p>

    <QuestionList :questions="questionSet.questions" :context="questionSet" @load="replaceQuestions">
      <PultButton v-if="questionSet.source.kind !== 'test'" icon="restart" size="sm" @click="resetToTest">
        Вернуть тестовые вопросы
      </PultButton>

      <PultButton icon="download" size="sm" @click="downloadExample">Скачать пример файла</PultButton>
    </QuestionList>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatQuestionsFile } from '@/game/questions/formatQuestionsFile';
import { TEST_QUESTIONS } from '@/game/questions/testQuestions';
import type { Question, QuestionSet } from '@/game/types';
import { downloadTextFile } from '@/platform/files/downloadTextFile';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import PultButton from '@/ui/pult/PultButton.vue';
import QuestionList from '@/ui/pult/QuestionList.vue';
import { pluralize } from '@/ui/shared/pluralize';

const EXAMPLE_FILE_NAME = 'пример-вопросов.txt';

const props = defineProps<{
  questionSet: QuestionSet;
  ask: (request: ConfirmRequest) => Promise<boolean>;
}>();

const emit = defineEmits<{
  change: [questionSet: QuestionSet];
}>();

const sourceLabel = computed(() => {
  const { source, questions } = props.questionSet;
  const count = questions.length;

  if (source.kind === 'test') {
    return `Тестовые вопросы (${count})`;
  }

  if (source.kind === 'combined') {
    return `Объединённый набор (${count})`;
  }

  return `Файл «${source.fileName}» (${count} ${pluralize({ count, forms: ['вопрос', 'вопроса', 'вопросов'] })})`;
});

const confirmReplace = async (newFileName: string): Promise<boolean> => {
  const { source } = props.questionSet;

  // Тестовые вопросы заменяются без вопросов (FR-14)
  if (source.kind === 'test') {
    return true;
  }

  const current = source.kind === 'combined' ? 'объединённый набор' : `вопросы из «${source.fileName}»`;

  return props.ask({
    message: `Заменить ${current} вопросами из «${newFileName}»?`,
    confirmLabel: 'Да, заменить',
  });
};

const replaceQuestions = async (questions: Question[], fileName: string): Promise<void> => {
  if (await confirmReplace(fileName)) {
    emit('change', { source: { kind: 'file', fileName }, questions });
  }
};

const resetToTest = async (): Promise<void> => {
  const isConfirmed = await props.ask({
    message: props.questionSet.source.kind === 'combined'
      ? 'Вернуть тестовые вопросы? Объединённый набор будет потерян.'
      : 'Вернуть тестовые вопросы? Загруженный файл придётся выбрать заново.',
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
</style>
