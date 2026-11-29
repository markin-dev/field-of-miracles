import { describe, expect, it } from 'vitest';
import { applySetupAction } from './applySetupAction';
import { createInitialState } from './createInitialState';
import type { GameState, Question, QuestionSet, RoundRandom, Team } from './types';

const FAKE_QUESTIONS: Question[] = [
  { text: 'Вопрос 1', answer: 'ЁЛКА' },
  { text: 'Вопрос 2', answer: 'СНЕГ' },
  { text: 'Вопрос 3', answer: 'ЛЁД' },
];

const FAKE_QUESTION_SET: QuestionSet = {
  source: { kind: 'file', fileName: 'вопросы.txt' },
  questions: FAKE_QUESTIONS,
};

const FAKE_TEAMS: Team[] = [
  { id: 'team-1', name: ' Ёлочки ' },
  { id: 'team-2', name: 'Снежинки' },
];

const SETUP_STATE: GameState = {
  ...createInitialState(),
  teams: FAKE_TEAMS,
  nextTeamNumber: 3,
};

const FAKE_RANDOM: RoundRandom = { questionRoll: 0, teamRoll: 0 };

const createTeams = (count: number): Team[] =>
  Array.from({ length: count }, (_, index) => ({ id: `team-${index + 1}`, name: `Команда ${index + 1}` }));

describe('applySetupAction', () => {
  describe('addTeam', () => {
    it('Should add team with empty name and next id', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'addTeam' });

      expect(state.teams.at(-1)).toEqual({ id: 'team-3', name: '' });
    });

    it('Should not reuse id after team removal', () => {
      const withoutLast = applySetupAction(SETUP_STATE, { type: 'removeTeam', teamId: 'team-2' });
      const state = applySetupAction(withoutLast, { type: 'addTeam' });

      expect(state.teams.map(({ id }) => id)).toEqual(['team-1', 'team-3']);
    });

    it('Should not add seventh team', () => {
      const state: GameState = { ...SETUP_STATE, teams: createTeams(6), nextTeamNumber: 7 };

      expect(applySetupAction(state, { type: 'addTeam' })).toBe(state);
    });
  });

  describe('renameTeam', () => {
    it('Should keep name as typed', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'renameTeam', teamId: 'team-2', name: 'Дед ' });

      expect(state.teams[1].name).toBe('Дед ');
    });

    it('Should keep other teams unchanged', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'renameTeam', teamId: 'team-2', name: 'Шишки' });

      expect(state.teams[0]).toBe(FAKE_TEAMS[0]);
    });
  });

  describe('removeTeam', () => {
    it('Should remove team by id', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'removeTeam', teamId: 'team-1' });

      expect(state.teams).toEqual([FAKE_TEAMS[1]]);
    });
  });

  describe('setQuestions', () => {
    it('Should replace question set', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'setQuestions', questionSet: FAKE_QUESTION_SET });

      expect(state.questionSet).toBe(FAKE_QUESTION_SET);
    });

    it('Should reduce round count to number of questions', () => {
      const state = applySetupAction(
        { ...SETUP_STATE, roundCount: 5 },
        { type: 'setQuestions', questionSet: FAKE_QUESTION_SET },
      );

      expect(state.roundCount).toBe(3);
    });
  });

  describe('setRoundCount', () => {
    it.each([
      [3, 3],
      [0, 1],
      [10, 5],
      [2.6, 3],
    ] satisfies [number, number][])('Should set round count %s as %s with 5 questions', (roundCount, expected) => {
      const state = applySetupAction(SETUP_STATE, { type: 'setRoundCount', roundCount });

      expect(state.roundCount).toBe(expected);
    });
  });

  describe('startGame', () => {
    it('Should switch to first round of game', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'startGame', random: FAKE_RANDOM });

      expect([state.stage, state.currentRound]).toEqual(['playing', 1]);
    });

    it('Should start first round', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'startGame', random: FAKE_RANDOM });

      expect(state.round).toEqual({
        questionIndex: 0,
        currentTeamId: 'team-1',
        eliminatedTeamIds: [],
        namedLetters: [],
        outcome: null,
        lastSpin: null,
        phase: 'spin',
        prizeTeamIds: [],
        lastSnowball: null,
      });
    });

    it('Should give every team zero score', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'startGame', random: FAKE_RANDOM });

      expect(state.scores).toEqual({ 'team-1': { total: 0, round: 0 }, 'team-2': { total: 0, round: 0 } });
    });

    it('Should trim team names', () => {
      const state = applySetupAction(SETUP_STATE, { type: 'startGame', random: FAKE_RANDOM });

      expect(state.teams[0].name).toBe('Ёлочки');
    });

    it('Should keep setup when game cannot start', () => {
      const state: GameState = { ...SETUP_STATE, teams: [FAKE_TEAMS[0]] };

      expect(applySetupAction(state, { type: 'startGame', random: FAKE_RANDOM })).toBe(state);
    });
  });

  describe('game actions', () => {
    it.each([
      [{ type: 'nameLetter', letter: 'А' }],
      [{ type: 'passTurn' }],
      [{ type: 'nextRound', random: FAKE_RANDOM }],
      [{ type: 'finishGame' }],
      [{ type: 'newGame' }],
    ] satisfies [Parameters<typeof applySetupAction>[1]][])('Should ignore %o during setup', (action) => {
      expect(applySetupAction(SETUP_STATE, action)).toBe(SETUP_STATE);
    });
  });
});
