import { nextTick, shallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Spin } from '@/game/types';
import { getSectorAtRotation } from '@/ui/shared/wheelGeometry';
import { RESULT_DURATION_MS, SPIN_DURATION_MS } from '@/ui/shared/wheelTiming';
import { useWheelSpin } from './useWheelSpin';

const FAKE_SPIN: Spin = { id: 3, sectorIndex: 7, offsetRoll: 0.5, turnsRoll: 0.5, teamId: 'team-1' };
const NEXT_SPIN: Spin = { id: 4, sectorIndex: 2, offsetRoll: 0.1, turnsRoll: 0.9, teamId: 'team-2' };

vi.useFakeTimers();

const initWheel = (spin: Spin | null): { spinRef: { value: Spin | null } } & ReturnType<typeof useWheelSpin> => {
  const spinRef = shallowRef<Spin | null>(spin);
  const wheel = useWheelSpin({ getSpin: () => spinRef.value });

  wheel.init();

  return { spinRef, ...wheel };
};

const spinAgain = async (spinRef: { value: Spin | null }): Promise<void> => {
  spinRef.value = NEXT_SPIN;
  await nextTick();
};

afterEach(() => vi.clearAllMocks());

describe('useWheelSpin', () => {
  describe('init', () => {
    it('Should keep wheel hidden when spin is already known', () => {
      const { phase } = initWheel(FAKE_SPIN);

      expect(phase.value).toBe('hidden');
    });

    it('Should place wheel at last spin without animation', () => {
      const { rotation, isAnimated } = initWheel(FAKE_SPIN);

      expect([getSectorAtRotation({ rotation: rotation.value, sectorCount: 18 }), isAnimated.value]).toEqual([7, false]);
    });
  });

  describe('new spin', () => {
    it('Should start spinning with animation', async () => {
      const { spinRef, phase, isAnimated } = initWheel(FAKE_SPIN);

      await spinAgain(spinRef);

      expect([phase.value, isAnimated.value]).toEqual(['spinning', true]);
    });

    it('Should turn wheel forward to new sector', async () => {
      const { spinRef, rotation } = initWheel(FAKE_SPIN);
      const previousRotation = rotation.value;

      await spinAgain(spinRef);

      expect([rotation.value > previousRotation, getSectorAtRotation({ rotation: rotation.value, sectorCount: 18 })]).toEqual([
        true,
        2,
      ]);
    });

    it('Should show result after spin duration', async () => {
      const { spinRef, phase } = initWheel(FAKE_SPIN);

      await spinAgain(spinRef);
      vi.advanceTimersByTime(SPIN_DURATION_MS);

      expect(phase.value).toBe('result');
    });

    it('Should hide wheel after result duration', async () => {
      const { spinRef, phase } = initWheel(FAKE_SPIN);

      await spinAgain(spinRef);
      vi.advanceTimersByTime(SPIN_DURATION_MS + RESULT_DURATION_MS);

      expect(phase.value).toBe('hidden');
    });

    it('Should start spinning for first spin of game', async () => {
      const { spinRef, phase } = initWheel(null);

      await spinAgain(spinRef);

      expect(phase.value).toBe('spinning');
    });
  });

  describe('undone spin', () => {
    it('Should place wheel at previous spin without animation', async () => {
      const { spinRef, phase, isAnimated, rotation } = initWheel(NEXT_SPIN);

      spinRef.value = FAKE_SPIN;
      await nextTick();

      expect([phase.value, isAnimated.value, getSectorAtRotation({ rotation: rotation.value, sectorCount: 18 })]).toEqual([
        'hidden',
        false,
        7,
      ]);
    });

    it('Should stop spinning when spin is undone during animation', async () => {
      const { spinRef, phase } = initWheel(FAKE_SPIN);

      await spinAgain(spinRef);
      spinRef.value = FAKE_SPIN;
      await nextTick();
      vi.advanceTimersByTime(SPIN_DURATION_MS);

      expect(phase.value).toBe('hidden');
    });
  });

  describe('destroy', () => {
    it('Should stop watching spins', async () => {
      const { spinRef, phase, destroy } = initWheel(FAKE_SPIN);

      destroy();
      await spinAgain(spinRef);

      expect(phase.value).toBe('hidden');
    });
  });
});
