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
  lastSpin: null,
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

// Псевдослучайные числа 0…1 (генератор Парка — Миллера) — повторяемо, без случайности в тестах
const createRolls = (count: number): number[] => {
  const generator = { seed: 12345 };

  return Array.from({ length: count }, () => {
    generator.seed = (generator.seed * 48271) % 2147483647;

    return generator.seed / 2147483647;
  });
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

  describe('spinWheel', () => {
    it('Should remember spin with next id', () => {
      const state = applyRoundAction(
        { ...FAKE_STATE, spinCount: 7 },
        { type: 'spinWheel', random: { sectorRoll: 0.5, offsetRoll: 0.3, turnsRoll: 0.9 } },
      );

      expect([state.spinCount, state.round?.lastSpin]).toEqual([
        8,
        { id: 8, sectorIndex: 9, offsetRoll: 0.3, turnsRoll: 0.9 },
      ]);
    });

    it('Should pick every sector about equally often', () => {
      const counts = createRolls(18000).reduce<number[]>((result, roll) => {
        const sectorIndex = applyRoundAction(FAKE_STATE, {
          type: 'spinWheel',
          random: { sectorRoll: roll, offsetRoll: 0, turnsRoll: 0 },
        }).round?.lastSpin?.sectorIndex;

        return result.map((count, index) => (index === sectorIndex ? count + 1 : count));
      }, Array.from({ length: 18 }, () => 0));

      expect(counts.every((count) => count >= 900 && count <= 1100)).toBe(true);
    });
  });

  describe('finished round', () => {
    it.each([
      [{ type: 'nameLetter', letter: 'Л' }],
      [{ type: 'passTurn' }],
      [{ type: 'guessWord', isCorrect: true }],
      [{ type: 'revealWord' }],
      [{ type: 'spinWheel', random: { sectorRoll: 0, offsetRoll: 0, turnsRoll: 0 } }],
    ] satisfies [Parameters<typeof applyRoundAction>[1]][])('Should ignore %o', (action) => {
      const state = withRound({ outcome: { kind: 'noWinner' } });

      expect(applyRoundAction(state, action)).toBe(state);
    });
  });
});
