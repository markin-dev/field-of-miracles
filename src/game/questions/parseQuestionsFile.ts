import { GAME_CONFIG } from '@/game/config';
import type { Question } from '@/game/types';
import { countLetters } from './countLetters';
import { normalizeAnswer } from './normalizeAnswer';

export type QuestionFileError = {
  // С единицы, как ведущий считает блоки в файле; 0 — ошибка файла целиком
  blockNumber: number;
  preview: string;
  message: string;
};

export type ParseQuestionsResult =
  | { isValid: true; questions: Question[] }
  | { isValid: false; errors: QuestionFileError[] };

type BlockResult = { question: Question } | { error: QuestionFileError };

type ParseBlockParams = {
  lines: string[];
  blockNumber: number;
};

const PREVIEW_LENGTH = 40;
const ANSWER_PATTERN = /^[А-ЯЁ]+(?:[ -][А-ЯЁ]+)*$/;

const getPreview = (text: string): string =>
  text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text;

const splitBlocks = (text: string): string[][] => {
  const blocks: string[][] = [[]];

  text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .forEach((line) => {
      if (line === '') {
        blocks.push([]);

        return;
      }

      blocks[blocks.length - 1].push(line);
    });

  return blocks.filter((lines) => lines.length > 0);
};

const getAnswerProblem = (answer: string): string | null => {
  if (!ANSWER_PATTERN.test(answer)) {
    return `Ответ «${answer}»: можно только русские буквы, пробелы и дефис`;
  }

  const letterCount = countLetters(answer);

  return letterCount > GAME_CONFIG.maxAnswerLetters
    ? `Ответ «${answer}»: ${letterCount} букв, можно не больше ${GAME_CONFIG.maxAnswerLetters}`
    : null;
};

const parseBlock = ({ lines, blockNumber }: ParseBlockParams): BlockResult => {
  if (lines.length < 2) {
    return {
      error: { blockNumber, preview: getPreview(lines[0]), message: 'Нужны две строки: вопрос и под ним ответ' },
    };
  }

  const text = lines.slice(0, -1).join('\n');
  const answer = normalizeAnswer(lines[lines.length - 1]);
  const problem = getAnswerProblem(answer);

  return problem === null
    ? { question: { text, answer } }
    : { error: { blockNumber, preview: getPreview(text), message: problem } };
};

export const parseQuestionsFile = (text: string): ParseQuestionsResult => {
  const results = splitBlocks(text).map((lines, index) => parseBlock({ lines, blockNumber: index + 1 }));

  if (results.length === 0) {
    return { isValid: false, errors: [{ blockNumber: 0, preview: '', message: 'В файле нет ни одного вопроса' }] };
  }

  const errors = results.flatMap((result) => ('error' in result ? [result.error] : []));

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  return { isValid: true, questions: results.flatMap((result) => ('question' in result ? [result.question] : [])) };
};
