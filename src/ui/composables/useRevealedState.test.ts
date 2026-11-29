import { nextTick, ref, shallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { GameState } from '@/game/types';
import { useRevealedState } from './useRevealedState';

const BEFORE_SPIN: GameState = { ...createInitialState(), stage: 'playing', spinCount: 1 };
const AFTER_SPIN: GameState = { ...BEFORE_SPIN, spinCount: 2 };
const AFTER_LETTER: GameState = { ...AFTER_SPIN, currentRound: 2 };

const initRevealed = (): { stateRef: { value: GameState }; spinningRef: { value: boolean } } & ReturnType<typeof useRevealedState> => {
  const stateRef = shallowRef<GameState>(BEFORE_SPIN);
  const spinningRef = ref(false);
  const revealed = useRevealedState({ getState: () => stateRef.value, isSpinning: () => spinningRef.value });

  revealed.init();

  return { stateRef, spinningRef, ...revealed };
};

afterEach(() => vi.clearAllMocks());

describe('useRevealedState', () => {
  it('Should show state before spin while wheel is spinning', async () => {
    const { stateRef, spinningRef, revealedState } = initRevealed();

    stateRef.value = AFTER_SPIN;
    spinningRef.value = true;
    await nextTick();

    expect(revealedState.value).toBe(BEFORE_SPIN);
  });

  it('Should show new state after wheel stops', async () => {
    const { stateRef, spinningRef, revealedState } = initRevealed();

    stateRef.value = AFTER_SPIN;
    spinningRef.value = true;
    await nextTick();
    spinningRef.value = false;

    expect(revealedState.value).toBe(AFTER_SPIN);
  });

  it('Should show current state for actions without spin', async () => {
    const { stateRef, revealedState } = initRevealed();

    stateRef.value = AFTER_SPIN;
    await nextTick();
    stateRef.value = AFTER_LETTER;
    await nextTick();

    expect(revealedState.value).toBe(AFTER_LETTER);
  });

  it('Should show undone state right away even while spinning', async () => {
    const { stateRef, spinningRef, revealedState } = initRevealed();

    stateRef.value = AFTER_SPIN;
    spinningRef.value = true;
    await nextTick();
    stateRef.value = BEFORE_SPIN;
    await nextTick();

    expect(revealedState.value).toBe(BEFORE_SPIN);
  });
});
