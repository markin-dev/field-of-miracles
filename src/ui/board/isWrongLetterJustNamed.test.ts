import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundState } from '@/game/types';
import { isWrongLetterJustNamed } from './isWrongLetterJustNamed';

const FAKE_ROUND: RoundState = {
  questionIndex: 0,
  currentTeamId: 'team-1',
  eliminatedTeamIds: [],
  namedLetters: ['Ш'],
  outcome: null,
  lastSpin: null,
  phase: 'letter',
  prizeTeamIds: [],
  lastSnowball: null,
};

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  currentRound: 1,
  questionSet: { source: { kind: 'test' }, questions: [{ text: 'Загадка', answer: 'ШАРАДА' }] },
  round: FAKE_ROUND,
};

const withNamed = (namedLetters: string[]): GameState => ({ ...FAKE_STATE, round: { ...FAKE_ROUND, namedLetters } });

const YO_STATE: GameState = {
  ...FAKE_STATE,
  questionSet: { source: { kind: 'test' }, questions: [{ text: 'Загадка', answer: 'ЁЛКА' }] },
  round: { ...FAKE_ROUND, namedLetters: [] },
};

describe('isWrongLetterJustNamed', () => {
  it.each([
    ['wrong letter named', withNamed(['Ш']), withNamed(['Ш', 'Б']), true],
    ['correct letter named', withNamed(['Ш']), withNamed(['Ш', 'А']), false],
    ['Е opens Ё', YO_STATE, { ...YO_STATE, round: { ...FAKE_ROUND, namedLetters: ['Е'] } }, false],
    ['wrong letter undone', withNamed(['Ш', 'Б']), withNamed(['Ш']), false],
    ['another round started', withNamed(['Ш', 'Б']), { ...withNamed(['Ш', 'Б']), currentRound: 2 }, false],
    [
      'another question opened',
      withNamed(['Ш', 'Б']),
      { ...withNamed(['Ш', 'Б']), round: { ...FAKE_ROUND, questionIndex: 1, namedLetters: ['Ш', 'Б'] } },
      false,
    ],
    ['nothing changed', withNamed(['Ш', 'Б']), withNamed(['Ш', 'Б']), false],
    ['returned to setup', withNamed(['Ш', 'Б']), { ...withNamed(['Ш', 'Б']), stage: 'setup', round: null }, false],
    ['game finished', withNamed(['Ш', 'Б']), { ...withNamed(['Ш', 'Б']), stage: 'finished' }, false],
  ] satisfies [string, GameState, GameState, boolean][])('Should handle %s', (_, previous, next, expected) => {
    expect(isWrongLetterJustNamed({ previous, next })).toBe(expected);
  });
});
