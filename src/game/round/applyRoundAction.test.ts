import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundState } from '@/game/types';
import { applyRoundAction } from './applyRoundAction';

const FAKE_ROUND: RoundState = {
  questionIndex: 0,
  currentTeamId: 'team-1',
  eliminatedTeamIds: [],
  namedLetters: [],
  outcome: null,
};

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  teams: [
    { id: 'team-1', name: 'Ёлочки' },
    { id: 'team-2', name: 'Снежинки' },
    { id: 'team-3', name: 'Шишки' },
  ],
  nextTeamNumber: 4,
  questionSet: { source: { kind: 'test' }, questions: [{ text: 'Что наряжают?', answer: 'ЁЛКА' }] },
  roundCount: 1,
  currentRound: 1,
  round: FAKE_ROUND,
  playedQuestionIndexes: [0],
  startedTeamIds: ['team-1'],
};

const withRound = (changes: Partial<RoundState>): GameState => ({ ...FAKE_STATE, round: { ...FAKE_ROUND, ...changes } });

describe('applyRoundAction', () => {
  describe('nameLetter', () => {
    it('Should remember letter from answer and keep turn', () => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'nameLetter', letter: 'л' });

      expect(round).toEqual({ ...FAKE_ROUND, namedLetters: ['Л'] });
    });

    it('Should pass turn when letter is missing', () => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'nameLetter', letter: 'Б' });

      expect(round).toEqual({ ...FAKE_ROUND, namedLetters: ['Б'], currentTeamId: 'team-2' });
    });

    it('Should skip eliminated team when passing turn', () => {
      const { round } = applyRoundAction(withRound({ eliminatedTeamIds: ['team-2'] }), { type: 'nameLetter', letter: 'Б' });

      expect(round?.currentTeamId).toBe('team-3');
    });

    it('Should store Е for letter Ё', () => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'nameLetter', letter: 'Ё' });

      expect(round?.namedLetters).toEqual(['Е']);
    });

    it('Should open Ё when Е is named', () => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'nameLetter', letter: 'Е' });

      expect(round?.currentTeamId).toBe('team-1');
    });

    it('Should win round for team that opened last letter', () => {
      const { round } = applyRoundAction(withRound({ namedLetters: ['Е', 'Л', 'К'] }), { type: 'nameLetter', letter: 'А' });

      expect(round?.outcome).toEqual({ kind: 'won', teamId: 'team-1' });
    });

    it.each([
      ['already named letter', 'Л'],
      ['latin letter', 'L'],
      ['digit', '1'],
    ] satisfies [string, string][])('Should ignore %s', (_title, letter) => {
      const state = withRound({ namedLetters: ['Л'] });

      expect(applyRoundAction(state, { type: 'nameLetter', letter })).toBe(state);
    });
  });

  describe('passTurn', () => {
    it('Should give turn to next team', () => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'passTurn' });

      expect(round?.currentTeamId).toBe('team-2');
    });

    it('Should keep turn when other teams are eliminated', () => {
      const state = withRound({ eliminatedTeamIds: ['team-2', 'team-3'] });

      expect(applyRoundAction(state, { type: 'passTurn' })).toBe(state);
    });
  });

  describe('guessWord', () => {
    it('Should win round when word is correct', () => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'guessWord', isCorrect: true });

      expect(round?.outcome).toEqual({ kind: 'won', teamId: 'team-1' });
    });

    it('Should eliminate team and pass turn when word is wrong', () => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'guessWord', isCorrect: false });

      expect(round).toEqual({ ...FAKE_ROUND, eliminatedTeamIds: ['team-1'], currentTeamId: 'team-2' });
    });

    it('Should end round without winner when last team is wrong', () => {
      const state = withRound({ currentTeamId: 'team-3', eliminatedTeamIds: ['team-1', 'team-2'] });
      const { round } = applyRoundAction(state, { type: 'guessWord', isCorrect: false });

      expect(round?.outcome).toEqual({ kind: 'noWinner' });
    });
  });

  describe('revealWord', () => {
    it('Should end round without winner', () => {
      const { round } = applyRoundAction(FAKE_STATE, { type: 'revealWord' });

      expect(round?.outcome).toEqual({ kind: 'noWinner' });
    });
  });

  describe('finished round', () => {
    it.each([
      [{ type: 'nameLetter', letter: 'Л' }],
      [{ type: 'passTurn' }],
      [{ type: 'guessWord', isCorrect: true }],
      [{ type: 'revealWord' }],
    ] satisfies [Parameters<typeof applyRoundAction>[1]][])('Should ignore %o', (action) => {
      const state = withRound({ outcome: { kind: 'noWinner' } });

      expect(applyRoundAction(state, action)).toBe(state);
    });
  });
});
