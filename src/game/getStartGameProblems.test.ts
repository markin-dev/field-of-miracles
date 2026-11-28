import { describe, expect, it } from 'vitest';
import { createInitialState } from './createInitialState';
import { getStartGameProblems } from './getStartGameProblems';
import type { GameState } from './types';

const READY_STATE: GameState = {
  ...createInitialState(),
  teams: [
    { id: 'team-1', name: 'Ёлочки' },
    { id: 'team-2', name: 'Снежинки' },
  ],
  nextTeamNumber: 3,
};

type ProblemsCase = {
  title: string;
  state: GameState;
  expected: string[];
};

describe('getStartGameProblems', () => {
  it.each([
    { title: 'two named teams and questions', state: READY_STATE, expected: [] },
    {
      title: 'one team',
      state: { ...READY_STATE, teams: [{ id: 'team-1', name: 'Ёлочки' }] },
      expected: ['Нужно хотя бы 2 команды'],
    },
    {
      title: 'team without name',
      state: { ...READY_STATE, teams: [...READY_STATE.teams, { id: 'team-3', name: ' ' }] },
      expected: ['Исправьте названия команд'],
    },
    {
      title: 'no questions',
      state: { ...READY_STATE, questionSet: { source: { kind: 'file', fileName: 'пусто.txt' }, questions: [] } },
      expected: ['Нет вопросов'],
    },
  ] satisfies ProblemsCase[])('Should return problems for $title', ({ state, expected }) => {
    expect(getStartGameProblems(state)).toEqual(expected);
  });
});
