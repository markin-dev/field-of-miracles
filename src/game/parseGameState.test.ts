import { describe, expect, it } from 'vitest';
import { createInitialState } from './createInitialState';
import { parseGameState } from './parseGameState';
import type { GameState } from './types';

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  teams: [
    { id: 'team-1', name: 'Ёлочки' },
    { id: 'team-2', name: 'Снежинки' },
  ],
  nextTeamNumber: 3,
  questionSet: { source: { kind: 'file', fileName: 'вопросы.txt' }, questions: [{ text: 'Вопрос', answer: 'ЁЛКА' }] },
  roundCount: 1,
  currentRound: 1,
  round: {
    questionIndex: 0,
    currentTeamId: 'team-2',
    eliminatedTeamIds: ['team-1'],
    namedLetters: ['Л', 'Е'],
    outcome: { kind: 'won', teamId: 'team-2' },
    lastSpin: { id: 4, sectorIndex: 17, offsetRoll: 0.5, turnsRoll: 1 },
  },
  playedQuestionIndexes: [0],
  startedTeamIds: ['team-2'],
  spinCount: 4,
};

describe('parseGameState', () => {
  it('Should return state saved as JSON', () => {
    expect(parseGameState(JSON.parse(JSON.stringify(FAKE_STATE)))).toEqual(FAKE_STATE);
  });

  it.each([
    ['nothing saved', null],
    ['string', 'испорчено'],
    ['array', []],
    ['state of step 003', { ...FAKE_STATE, version: 2 }],
    ['unknown stage', { ...FAKE_STATE, stage: 'final' }],
    ['team without name', { ...FAKE_STATE, teams: [{ id: 'team-1' }] }],
    ['seven teams', { ...FAKE_STATE, teams: Array.from({ length: 7 }, (_, index) => ({ id: `t${index}`, name: 'А' })) }],
    ['negative counter', { ...FAKE_STATE, nextTeamNumber: -1 }],
    ['unknown question source', { ...FAKE_STATE, questionSet: { source: { kind: 'web' }, questions: [] } }],
    ['question without answer', { ...FAKE_STATE, questionSet: { source: { kind: 'test' }, questions: [{ text: 'В' }] } }],
    ['more rounds than questions', { ...FAKE_STATE, roundCount: 2 }],
    ['fractional round', { ...FAKE_STATE, currentRound: 1.5 }],
    ['round with unknown question', { ...FAKE_STATE, round: { ...FAKE_STATE.round, questionIndex: 5 } }],
    ['round with unknown outcome', { ...FAKE_STATE, round: { ...FAKE_STATE.round, outcome: { kind: 'draw' } } }],
    ['named letters of wrong type', { ...FAKE_STATE, round: { ...FAKE_STATE.round, namedLetters: [1] } }],
    ['no played questions list', { ...FAKE_STATE, playedQuestionIndexes: undefined }],
    ['spin of unknown sector', { ...FAKE_STATE, round: { ...FAKE_STATE.round, lastSpin: { ...FAKE_STATE.round?.lastSpin, sectorIndex: 18 } } }],
    ['spin roll above 1', { ...FAKE_STATE, round: { ...FAKE_STATE.round, lastSpin: { ...FAKE_STATE.round?.lastSpin, offsetRoll: 2 } } }],
    ['no spin counter', { ...FAKE_STATE, spinCount: undefined }],
  ] satisfies [string, unknown][])('Should return null for %s', (_title, value) => {
    expect(parseGameState(value)).toBeNull();
  });
});
