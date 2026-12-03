import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundState } from '@/game/types';
import type { SoundCue } from '@/platform/audio/types';
import { getRoundSounds } from './getRoundSounds';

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

// В ответе три «А»
const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  currentRound: 1,
  questionSet: { source: { kind: 'test' }, questions: [{ text: 'Загадка', answer: 'ШАРАДА' }] },
  round: FAKE_ROUND,
};

const withRound = (changes: Partial<RoundState>): GameState => ({ ...FAKE_STATE, round: { ...FAKE_ROUND, ...changes } });

const LETTER_A_STATE = withRound({ namedLetters: ['Ш', 'А'] });
const SNOWBALL_STATE = withRound({ lastSnowball: { fromTeamId: 'team-1', targetTeamId: 'team-2', amount: 300 } });
const ALMOST_OPENED_STATE = withRound({ namedLetters: ['Ш', 'Р', 'Д'] });
const LAST_LETTER_STATE = withRound({ namedLetters: ['Ш', 'Р', 'Д', 'А'], outcome: { kind: 'won', teamId: 'team-1' } });

const BELLS: SoundCue[] = [
  { name: 'bell', delayMs: 300, step: 0 },
  { name: 'bell', delayMs: 450, step: 1 },
  { name: 'bell', delayMs: 600, step: 2 },
];

describe('getRoundSounds', () => {
  it('Should ring bell for each opened cell with growing delay and pitch', () => {
    expect(getRoundSounds({ previous: FAKE_STATE, next: LETTER_A_STATE })).toEqual(BELLS);
  });

  it('Should play miss when letter is not in word', () => {
    const next = withRound({ namedLetters: ['Ш', 'Б'] });

    expect(getRoundSounds({ previous: FAKE_STATE, next })).toEqual([{ name: 'miss', delayMs: 0 }]);
  });

  it('Should play miss when word is wrong', () => {
    const next = withRound({ eliminatedTeamIds: ['team-1'] });

    expect(getRoundSounds({ previous: FAKE_STATE, next })).toEqual([{ name: 'miss', delayMs: 0 }]);
  });

  it('Should play whoosh when snowball is thrown', () => {
    expect(getRoundSounds({ previous: FAKE_STATE, next: SNOWBALL_STATE })).toEqual([{ name: 'whoosh', delayMs: 0 }]);
  });

  describe('word guessed', () => {
    it('Should ring bells and play jingle when last letter opens word', () => {
      expect(getRoundSounds({ previous: ALMOST_OPENED_STATE, next: LAST_LETTER_STATE })).toEqual([
        ...BELLS,
        { name: 'jingle', delayMs: 0 },
      ]);
    });

    it('Should play only jingle when whole word is named', () => {
      const next = withRound({ outcome: { kind: 'won', teamId: 'team-1' } });

      expect(getRoundSounds({ previous: FAKE_STATE, next })).toEqual([{ name: 'jingle', delayMs: 0 }]);
    });
  });

  it.each([
    ['round ended without winner', FAKE_STATE, withRound({ outcome: { kind: 'noWinner' } })],
    ['letter closed by undo', LETTER_A_STATE, FAKE_STATE],
    ['snowball cancelled by undo', SNOWBALL_STATE, FAKE_STATE],
    ['turn passed', FAKE_STATE, withRound({ currentTeamId: 'team-2' })],
    ['prize taken', FAKE_STATE, withRound({ eliminatedTeamIds: ['team-1'], prizeTeamIds: ['team-1'] })],
    ['next round started', LAST_LETTER_STATE, { ...FAKE_STATE, currentRound: 2, round: { ...FAKE_ROUND, namedLetters: [] } }],
    ['game finished', LAST_LETTER_STATE, { ...LAST_LETTER_STATE, stage: 'finished' }],
  ] satisfies [string, GameState, GameState][])('Should stay silent when %s', (_, previous, next) => {
    expect(getRoundSounds({ previous, next })).toEqual([]);
  });
});
