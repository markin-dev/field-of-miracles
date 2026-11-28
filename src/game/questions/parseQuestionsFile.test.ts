import { describe, expect, it } from 'vitest';
import { parseQuestionsFile, type ParseQuestionsResult } from './parseQuestionsFile';

type ParseCase = {
  title: string;
  text: string;
  expected: ParseQuestionsResult;
};

describe('parseQuestionsFile', () => {
  describe('valid file', () => {
    it.each([
      {
        title: 'one question',
        text: 'Кого лепят зимой?\nснеговик',
        expected: { isValid: true, questions: [{ text: 'Кого лепят зимой?', answer: 'СНЕГОВИК' }] },
      },
      {
        title: 'blocks separated by several blank lines with spaces',
        text: 'Вопрос один\nёлка\n\n  \n\nВопрос два\nновый  год\n',
        expected: {
          isValid: true,
          questions: [
            { text: 'Вопрос один', answer: 'ЁЛКА' },
            { text: 'Вопрос два', answer: 'НОВЫЙ ГОД' },
          ],
        },
      },
      {
        title: 'multiline question and windows line breaks',
        text: 'Первая строка\r\nвторая строка\r\nжар-птица\r\n',
        expected: { isValid: true, questions: [{ text: 'Первая строка\nвторая строка', answer: 'ЖАР-ПТИЦА' }] },
      },
      {
        title: 'byte order mark',
        text: '﻿Вопрос\nёлка',
        expected: { isValid: true, questions: [{ text: 'Вопрос', answer: 'ЁЛКА' }] },
      },
      {
        title: 'answer of exactly 20 letters',
        text: 'Вопрос\nновогодняя ночь и салют',
        expected: { isValid: true, questions: [{ text: 'Вопрос', answer: 'НОВОГОДНЯЯ НОЧЬ И САЛЮТ' }] },
      },
    ] satisfies ParseCase[])('Should parse $title', ({ text, expected }) => {
      expect(parseQuestionsFile(text)).toEqual(expected);
    });
  });

  describe('errors', () => {
    it.each([
      {
        title: 'empty file',
        text: '\n  \n',
        expected: { isValid: false, errors: [{ blockNumber: 0, preview: '', message: 'В файле нет ни одного вопроса' }] },
      },
      {
        title: 'block of one line',
        text: 'Вопрос\nёлка\n\nВопрос без ответа',
        expected: {
          isValid: false,
          errors: [{ blockNumber: 2, preview: 'Вопрос без ответа', message: 'Нужны две строки: вопрос и под ним ответ' }],
        },
      },
      {
        title: 'latin letters in answer',
        text: 'Вопрос\nyolka',
        expected: {
          isValid: false,
          errors: [{ blockNumber: 1, preview: 'Вопрос', message: 'Ответ «YOLKA»: можно только русские буквы, пробелы и дефис' }],
        },
      },
      {
        title: 'digits in answer',
        text: 'Вопрос\n2025 год',
        expected: {
          isValid: false,
          errors: [{ blockNumber: 1, preview: 'Вопрос', message: 'Ответ «2025 ГОД»: можно только русские буквы, пробелы и дефис' }],
        },
      },
      {
        title: 'answer longer than 20 letters',
        text: 'Вопрос\nдед мороз со снегурочкой',
        expected: {
          isValid: false,
          errors: [{ blockNumber: 1, preview: 'Вопрос', message: 'Ответ «ДЕД МОРОЗ СО СНЕГУРОЧКОЙ»: 21 букв, можно не больше 20' }],
        },
      },
      {
        title: 'long question',
        text: 'Очень длинный вопрос, который не помещается в предпросмотр целиком\nyolka',
        expected: {
          isValid: false,
          errors: [
            {
              blockNumber: 1,
              preview: 'Очень длинный вопрос, который не помещае…',
              message: 'Ответ «YOLKA»: можно только русские буквы, пробелы и дефис',
            },
          ],
        },
      },
    ] satisfies ParseCase[])('Should report $title', ({ text, expected }) => {
      expect(parseQuestionsFile(text)).toEqual(expected);
    });

    it('Should report every invalid block', () => {
      const result = parseQuestionsFile('В1\nyolka\n\nВ2\nёлка\n\nВ3');

      expect(result.isValid ? [] : result.errors.map(({ blockNumber }) => blockNumber)).toEqual([1, 3]);
    });
  });
});
