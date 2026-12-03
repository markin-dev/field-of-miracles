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
  prizeTeamIds: [],
  lastSnowball: null,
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
    {
      title: 'double',
      round: { phase: 'letter' },
      sector: 'double',
      expected: '«Ёлочки»: назовите букву или слово — очки раунда ×2, при нуле — 300',
    },
    {
      title: 'plus',
      round: { phase: 'cell' },
      sector: 'plus',
      expected: '«Ёлочки»: назовите номер клетки или слово. За каждую открытую клетку — 300 очков',
    },
    {
      title: 'bankrupt of previous team',
      round: { currentTeamId: 'team-2' },
      sector: 'bankrupt',
      expected: 'Банкрот у «Ёлочки»: очки раунда сгорели. Крутит «Снежинки»',
    },
    { title: 'zero of previous team', round: { currentTeamId: 'team-2' }, sector: 'zero', expected: 'Ноль у «Ёлочки». Крутит «Снежинки»' },
    {
      title: 'prize choice',
      round: { phase: 'prize' },
      sector: 'prize',
      expected: '«Ёлочки»: Приз! Забрать приз и выйти из раунда или играть букву за 1000',
    },
    { title: 'declined prize', round: { phase: 'letter' }, sector: 'prize', expected: '«Ёлочки»: назовите букву или слово — 1000 за каждую букву' },
    {
      title: 'prize taken by previous team',
      round: { currentTeamId: 'team-2', prizeTeamIds: ['team-1'] },
      sector: 'prize',
      expected: '«Ёлочки» забрали приз. Крутит «Снежинки»',
    },
    { title: 'snowball choice', round: { phase: 'snowball' }, sector: 'snowball', expected: '«Ёлочки»: Снежок! В кого бросаем?' },
    {
      title: 'thrown snowball',
      round: { lastSnowball: { fromTeamId: 'team-1', targetTeamId: 'team-2', amount: 300 } },
      sector: 'snowball',
      expected: 'Снежок: «Ёлочки» забрали 300 у «Снежинки». Крутите барабан',
    },
    {
      title: 'snowball without target',
      round: { phase: 'letter' },
      sector: 'snowball',
      expected: 'Снежок: бросать не в кого. «Ёлочки»: назовите букву или слово — 350 за каждую букву',
    },
    { title: 'spin after letter on snowball', round: {}, sector: 'snowball', expected: '«Ёлочки»: крутите барабан' },
    { title: 'spin after guessed letter', round: {}, sector: '500', expected: '«Ёлочки»: крутите барабан' },
    { title: 'finished round', round: { outcome: { kind: 'noWinner' } }, expected: '' },
  ] satisfies HintCase[])('Should hint for $title', ({ round, sector, expected }) => {
    expect(getTurnHint(withRound({ round, sector }))).toBe(expected);
  });
});
