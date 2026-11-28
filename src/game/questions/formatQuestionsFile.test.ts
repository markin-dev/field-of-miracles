import { describe, expect, it } from 'vitest';
import { formatQuestionsFile } from './formatQuestionsFile';

describe('formatQuestionsFile', () => {
  it('Should write blocks of question and answer separated by blank line', () => {
    const text = formatQuestionsFile([
      { text: 'Вопрос один', answer: 'ЁЛКА' },
      { text: 'Вопрос\nдва', answer: 'НОВЫЙ ГОД' },
    ]);

    expect(text).toBe('Вопрос один\nЁЛКА\n\nВопрос\nдва\nНОВЫЙ ГОД\n');
  });
});
