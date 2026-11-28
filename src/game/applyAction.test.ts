import { describe, expect, it } from 'vitest';
import { applyAction } from './applyAction';
import { createInitialState } from './createInitialState';
import type { GameAction, GameState, Question, QuestionSet, Team } from './types';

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

const PLAYING_STATE: GameState = {
  ...SETUP_STATE,
  stage: 'playing',
  currentRound: 1,
};

const createTeams = (count: number): Team[] =>
  Array.from({ length: count }, (_, index) => ({ id: `team-${index + 1}`, name: `Команда ${index + 1}` }));

describe('applyAction', () => {
  describe('addTeam', () => {
    it('Should add team with empty name and next id', () => {
      const state = applyAction(SETUP_STATE, { type: 'addTeam' });

      expect(state.teams.at(-1)).toEqual({ id: 'team-3', name: '' });
    });

    it('Should not reuse id after team removal', () => {
      const withoutLast = applyAction(SETUP_STATE, { type: 'removeTeam', teamId: 'team-2' });
      const state = applyAction(withoutLast, { type: 'addTeam' });

      expect(state.teams.map(({ id }) => id)).toEqual(['team-1', 'team-3']);
    });

    it('Should not add seventh team', () => {
      const state: GameState = { ...SETUP_STATE, teams: createTeams(6), nextTeamNumber: 7 };

      expect(applyAction(state, { type: 'addTeam' })).toBe(state);
    });
  });

  describe('renameTeam', () => {
    it('Should keep name as typed', () => {
      const state = applyAction(SETUP_STATE, { type: 'renameTeam', teamId: 'team-2', name: 'Дед ' });

      expect(state.teams[1].name).toBe('Дед ');
    });

    it('Should keep other teams unchanged', () => {
      const state = applyAction(SETUP_STATE, { type: 'renameTeam', teamId: 'team-2', name: 'Шишки' });

      expect(state.teams[0]).toBe(FAKE_TEAMS[0]);
    });
  });

  describe('removeTeam', () => {
    it('Should remove team by id', () => {
      const state = applyAction(SETUP_STATE, { type: 'removeTeam', teamId: 'team-1' });

      expect(state.teams).toEqual([FAKE_TEAMS[1]]);
    });
  });

  describe('setQuestions', () => {
    it('Should replace question set', () => {
      const state = applyAction(SETUP_STATE, { type: 'setQuestions', questionSet: FAKE_QUESTION_SET });

      expect(state.questionSet).toBe(FAKE_QUESTION_SET);
    });

    it('Should reduce round count to number of questions', () => {
      const state = applyAction(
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
      const state = applyAction(SETUP_STATE, { type: 'setRoundCount', roundCount });

      expect(state.roundCount).toBe(expected);
    });
  });

  describe('startGame', () => {
    it('Should switch to first round of game', () => {
      const state = applyAction(SETUP_STATE, { type: 'startGame' });

      expect([state.stage, state.currentRound]).toEqual(['playing', 1]);
    });

    it('Should trim team names', () => {
      const state = applyAction(SETUP_STATE, { type: 'startGame' });

      expect(state.teams[0].name).toBe('Ёлочки');
    });

    it('Should keep setup when game cannot start', () => {
      const state: GameState = { ...SETUP_STATE, teams: [FAKE_TEAMS[0]] };

      expect(applyAction(state, { type: 'startGame' })).toBe(state);
    });
  });

  describe('newGame', () => {
    it('Should return to setup keeping teams, questions and round count', () => {
      const state = applyAction(PLAYING_STATE, { type: 'newGame' });

      expect(state).toEqual({ ...PLAYING_STATE, stage: 'setup', currentRound: 0 });
    });
  });

  describe('during game', () => {
    it.each([
      [{ type: 'addTeam' }],
      [{ type: 'renameTeam', teamId: 'team-1', name: 'Шишки' }],
      [{ type: 'removeTeam', teamId: 'team-1' }],
      [{ type: 'setQuestions', questionSet: FAKE_QUESTION_SET }],
      [{ type: 'setRoundCount', roundCount: 2 }],
      [{ type: 'startGame' }],
    ] satisfies [GameAction][])('Should ignore setup action %o', (action) => {
      expect(applyAction(PLAYING_STATE, action)).toBe(PLAYING_STATE);
    });
  });
});
