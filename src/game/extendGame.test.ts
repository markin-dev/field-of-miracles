import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyAction } from './applyAction';
import { createInitialState } from './createInitialState';
import { getStandings } from './finish/getStandings';
import { getRemainingQuestionIndexes } from './questions/getRemainingQuestionIndexes';
import { TEST_QUESTIONS } from './questions/testQuestions';
import type { GameAction, GameState } from './types';

const FAKE_RANDOM = { questionRoll: 0, teamRoll: 0 };
const FAKE_EXTEND: GameAction = { type: 'extendGame', additionalRounds: 1, random: FAKE_RANDOM };
const FAKE_APPEND: GameAction = { type: 'appendQuestions', questions: TEST_QUESTIONS };

const FAKE_SETUP: GameState = {
  ...createInitialState(),
  teams: [{ id: 'a', name: 'А' }, { id: 'b', name: 'Б' }],
  roundCount: 1,
  questionSet: { source: { kind: 'test' }, questions: TEST_QUESTIONS.slice(0, 3) },
};

const FAKE_PLAYING = applyAction(FAKE_SETUP, { type: 'startGame', random: FAKE_RANDOM });
const FAKE_OVER = applyAction(FAKE_PLAYING, { type: 'revealWord' });
const FAKE_FINISHED = applyAction(FAKE_OVER, { type: 'finishGame' });

afterEach(() => vi.clearAllMocks());

describe('appendQuestions', () => {
  it('Should keep the first answer and accept different texts with the same answer', () => {
    const [played, remaining, , incoming] = TEST_QUESTIONS;
    const duplicate = { text: played.text.toLowerCase().replaceAll(' ', ' \n  '), answer: incoming.answer };
    const addition = { ...incoming, answer: remaining.answer };

    const next = applyAction(FAKE_FINISHED, {
      type: 'appendQuestions',
      questions: [duplicate, remaining, addition, incoming],
    });

    expect(next.questionSet.questions).toEqual([...FAKE_SETUP.questionSet.questions, addition]);
  });

  it('Should skip a duplicate file without recording an action', () => {
    const state = applyAction(FAKE_FINISHED, FAKE_APPEND);

    expect(applyAction(state, FAKE_APPEND)).toBe(state);
  });
});

describe('extendGame', () => {
  it.each([0, -1, 1.5, 3, NaN])('Should reject %s extra rounds', (additionalRounds) => {
    expect(applyAction(FAKE_FINISHED, { ...FAKE_EXTEND, additionalRounds })).toBe(FAKE_FINISHED);
  });

  it('Should keep totals and rotate starters while resetting the round and standings', () => {
    const state = {
      ...FAKE_FINISHED,
      scores: { a: { total: 100, round: 0 }, b: { total: 200, round: 0 } },
      revealedPlaceCount: 1,
    };

    expect(applyAction(state, { ...FAKE_EXTEND, additionalRounds: 2 })).toMatchObject({
      stage: 'playing',
      currentRound: 2,
      roundCount: 3,
      revealedPlaceCount: 0,
      scores: state.scores,
      round: { currentTeamId: 'b', questionIndex: 1, eliminatedTeamIds: [], outcome: null },
    });
  });

  it('Should recalculate standings after two additional rounds and reset eliminations', () => {
    const initial: GameState = {
      ...FAKE_FINISHED,
      scores: { a: { total: 400, round: 0 }, b: { total: 0, round: 0 } },
      revealedPlaceCount: 1,
    };

    const spin: GameAction = { type: 'spinWheel', random: { sectorRoll: 0, offsetRoll: 0, turnsRoll: 0 } };
    const miss: GameAction = { type: 'guessWord', isCorrect: false };

    const actions: GameAction[] = [
      { ...FAKE_EXTEND, additionalRounds: 2 },
      spin,
      miss,
      spin,
      miss,
      { type: 'nextRound', random: { questionRoll: 0, teamRoll: 1 } },
      spin,
      { type: 'guessWord', isCorrect: true },
      { type: 'finishGame' },
    ];

    const final = actions.reduce(applyAction, initial);

    expect({ ...final, standings: getStandings(final) }).toMatchObject({
      stage: 'finished',
      revealedPlaceCount: 0,
      playedQuestionIndexes: [0, 1, 2],
      round: { eliminatedTeamIds: [] },
      standings: [{ teamId: 'b', total: 1500 }, { teamId: 'a', total: 400 }],
    });
  });

  it('Should exclude original duplicates and previous rounds across extensions without a winner', () => {
    const [first, second, third] = TEST_QUESTIONS;

    const state: GameState = {
      ...FAKE_FINISHED,
      questionSet: { source: { kind: 'test' }, questions: [first, first, second, second, third] },
    };

    const extended = applyAction(state, FAKE_EXTEND);
    const finished = applyAction(applyAction(extended, { type: 'revealWord' }), { type: 'finishGame' });
    const repeated = applyAction(finished, FAKE_EXTEND);

    expect(repeated.playedQuestionIndexes).toEqual([0, 2, 4]);
  });

  it('Should exclude all played and duplicate texts even when a later copy was played', () => {
    const [first, second] = TEST_QUESTIONS;

    const state: GameState = {
      ...FAKE_FINISHED,
      questionSet: { source: { kind: 'test' }, questions: [first, second, first, second] },
      playedQuestionIndexes: [2],
    };

    expect(getRemainingQuestionIndexes(state)).toEqual([1]);
  });
});

describe('extension availability', () => {
  it.each([
    ['setup', FAKE_SETUP],
    ['playing', FAKE_PLAYING],
    ['shared victory', applyAction(FAKE_FINISHED, { type: 'revealNextPlace' })],
  ] satisfies [string, GameState][])('Should ignore both actions during %s', (_, state) => {
    expect([FAKE_APPEND, FAKE_EXTEND].every((action) => applyAction(state, action) === state)).toBe(true);
  });
});
