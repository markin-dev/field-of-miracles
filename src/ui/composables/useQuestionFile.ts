import { ref, useTemplateRef, watch, type Ref } from 'vue';
import { parseQuestionsFile, type QuestionFileError, type ParseQuestionsResult } from '@/game/questions/parseQuestionsFile';
import type { Question } from '@/game/types';
import { readTextFile } from '@/platform/files/readTextFile';

type Params = {
  context: () => object;
  onLoad: (questions: Question[], fileName: string) => void;
  onReading: (isReading: boolean) => void;
};

const parseFile = async (file: File): Promise<ParseQuestionsResult> => {
  try {
    return parseQuestionsFile(await readTextFile(file));
  } catch {
    return { isValid: false, errors: [{ blockNumber: 0, preview: '', message: 'Не удалось прочитать файл' }] };
  }
};

type UseQuestionFile = {
  fileErrors: Ref<QuestionFileError[]>;
  rejectedFileName: Ref<string>;
  isListVisible: Ref<boolean>;
  isReading: Ref<boolean>;
  chooseFile: () => void;
  loadFile: () => Promise<void>;
};

export const useQuestionFile = ({ context, onLoad, onReading }: Params): UseQuestionFile => {
  const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
  const fileErrors = ref<QuestionFileError[]>([]);
  const rejectedFileName = ref('');
  const isListVisible = ref(false);
  const isReading = ref(false);

  const chooseFile = (): void => fileInput.value?.click();

  watch(context, () => {
    fileErrors.value = [];
    isListVisible.value = false;
  });

  const loadFile = async (): Promise<void> => {
    const input = fileInput.value;
    const file = input?.files?.[0];

    if (!input || !file || isReading.value) {
      return;
    }

    // Разрешаем повторно выбрать тот же файл после исправления.
    input.value = '';
    isReading.value = true;
    onReading(true);
    fileErrors.value = [];

    const initial = context();
    const result = await parseFile(file);

    isReading.value = false;
    onReading(false);

    if (initial !== context() || fileInput.value !== input) {
      return;
    }

    if (!result.isValid) {
      fileErrors.value = result.errors;
      rejectedFileName.value = file.name;

      return;
    }

    onLoad(result.questions, file.name);
  };

  return { fileErrors, rejectedFileName, isListVisible, isReading, chooseFile, loadFile };
};
