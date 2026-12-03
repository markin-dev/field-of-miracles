import { describe, expect, it } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState } from '@/game/types';
import type { SoundName } from '@/platform/audio/types';
import { getFinishSound } from './getFinishSound';

const GROUP_COUNT = 3;

const PLAYING_STATE: GameState = { ...createInitialState(), stage: 'playing' };
const FINISHED_STATE: GameState = { ...createInitialState(), stage: 'finished', revealedPlaceCount: 0 };
const ONE_PLACE_STATE: GameState = { ...FINISHED_STATE, revealedPlaceCount: 1 };
const TWO_PLACES_STATE: GameState = { ...FINISHED_STATE, revealedPlaceCount: 2 };
const ALL_PLACES_STATE: GameState = { ...FINISHED_STATE, revealedPlaceCount: 3 };

describe('getFinishSound', () => {
  it.each([
    ['place opened', FINISHED_STATE, ONE_PLACE_STATE, 'place'],
    ['winner announced', TWO_PLACES_STATE, ALL_PLACES_STATE, 'winner'],
    ['game finished', PLAYING_STATE, FINISHED_STATE, null],
    ['place closed by undo', TWO_PLACES_STATE, ONE_PLACE_STATE, null],
    ['nothing changed', ONE_PLACE_STATE, ONE_PLACE_STATE, null],
  ] satisfies [string, GameState, GameState, SoundName | null][])('Should handle %s', (_, previous, next, expected) => {
    expect(getFinishSound({ previous, next, groupCount: GROUP_COUNT })).toBe(expected);
  });
});
