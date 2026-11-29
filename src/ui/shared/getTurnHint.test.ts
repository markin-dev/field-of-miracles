import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState, RoundState } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import { getTurnHint } from './getTurnHint';

const FAKE_ROUND: RoundState = {
  questionIndex: 0,
  currentTeamId: 'team-1',
  eliminatedTeamIds: [],
  namedLetters: [],
  outcome: null,
  lastSpin: null,
  phase: 'spin',
};

const FAKE_STATE: GameState = {
  ...createInitialState(),
  stage: 'playing',
  teams: [
    { id: 'team-1', name: 'Ёлочки' },
    { id: 'team-2', name: 'Снежинки' },
  ],
  round: FAKE_ROUND,
};

const sectorIndexOf = (kind: string): number =>
  WHEEL_SECTORS.findIndex((sector) => (sector.kind === 'points' ? String(sector.value) : sector.kind) === kind);

type HintCase = {
  title: string;
  round: Partial<RoundState>;
  sector?: string;
  expected: string;
};

// Крутила всегда первая команда: если ход у второй — значит, он перешёл после вращения
const withRound = ({ round, sector }: { round: Partial<RoundState>; sector?: string }): GameState => ({
  ...FAKE_STATE,
  round: {
    ...FAKE_ROUND,
    lastSpin:
      sector === undefined
        ? null
        : { id: 1, sectorIndex: sectorIndexOf(sector), offsetRoll: 0, turnsRoll: 0, teamId: 'team-1' },
    ...round,
  },
});

describe('getTurnHint', () => {
  it.each([
    { title: 'first spin', round: {}, expected: '«Ёлочки»: крутите барабан' },
    { title: 'points sector', round: { phase: 'letter' }, sector: '500', expected: '«Ёлочки»: назовите букву или слово — 500 за каждую букву' },
    { title: 'double', round: { phase: 'letter' }, sector: 'double', expected: '«Ёлочки»: назовите букву или слово — очки раунда ×2' },
    { title: 'plus', round: { phase: 'cell' }, sector: 'plus', expected: '«Ёлочки»: назовите номер клетки или слово' },
    {
      title: 'bankrupt of previous team',
      round: { currentTeamId: 'team-2' },
      sector: 'bankrupt',
      expected: 'Банкрот у «Ёлочки»: очки раунда сгорели. Крутит «Снежинки»',
    },
    { title: 'zero of previous team', round: { currentTeamId: 'team-2' }, sector: 'zero', expected: 'Ноль у «Ёлочки». Крутит «Снежинки»' },
    { title: 'prize', round: {}, sector: 'prize', expected: 'Сектор «ПРИЗ»: «Ёлочки» крутит снова' },
    { title: 'spin after guessed letter', round: {}, sector: '500', expected: '«Ёлочки»: крутите барабан' },
    { title: 'finished round', round: { outcome: { kind: 'noWinner' } }, expected: '' },
  ] satisfies HintCase[])('Should hint for $title', ({ round, sector, expected }) => {
    expect(getTurnHint(withRound({ round, sector }))).toBe(expected);
  });
});
