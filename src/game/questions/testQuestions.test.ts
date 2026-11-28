import { describe, expect, it } from 'vitest';
import { countLetters } from './countLetters';
import { formatQuestionsFile } from './formatQuestionsFile';
import { parseQuestionsFile } from './parseQuestionsFile';
import { TEST_QUESTIONS } from './testQuestions';

describe('TEST_QUESTIONS', () => {
  it('Should contain 5 questions', () => {
    expect(TEST_QUESTIONS).toHaveLength(5);
  });

  it.each([
    ['several words', (answer: string): boolean => answer.includes(' ')],
    ['hyphen', (answer: string): boolean => answer.includes('-')],
    ['letter Ё', (answer: string): boolean => answer.includes('Ё')],
    ['exactly 20 letters', (answer: string): boolean => countLetters(answer) === 20],
  ] satisfies [string, (answer: string) => boolean][])('Should have answer with %s', (_title, isMatching) => {
    expect(TEST_QUESTIONS.some(({ answer }) => isMatching(answer))).toBe(true);
  });

  it('Should have question of two lines', () => {
    expect(TEST_QUESTIONS.some(({ text }) => text.includes('\n'))).toBe(true);
  });

  it('Should parse back from example file unchanged', () => {
    expect(parseQuestionsFile(formatQuestionsFile(TEST_QUESTIONS))).toEqual({ isValid: true, questions: TEST_QUESTIONS });
  });
});
