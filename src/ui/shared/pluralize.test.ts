import { describe, expect, it } from 'vitest';
import { pluralize } from './pluralize';

describe('pluralize', () => {
  it.each([
    [1, 'вопрос'],
    [2, 'вопроса'],
    [4, 'вопроса'],
    [5, 'вопросов'],
    [11, 'вопросов'],
    [12, 'вопросов'],
    [21, 'вопрос'],
    [22, 'вопроса'],
    [0, 'вопросов'],
  ] satisfies [number, string][])('Should choose form for %s', (count, expected) => {
    expect(pluralize({ count, forms: ['вопрос', 'вопроса', 'вопросов'] })).toBe(expected);
  });
});
