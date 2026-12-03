import { nextTick, shallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Spin } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import { getSectorAtRotation } from '@/ui/shared/wheelGeometry';
import { RESULT_DURATION_MS, SPIN_DURATION_MS } from '@/ui/shared/wheelTiming';
import { useWheelSpin } from './useWheelSpin';

const FAKE_SPIN: Spin = { id: 3, sectorIndex: 7, offsetRoll: 0.5, turnsRoll: 0.5, teamId: 'team-1' };
const NEXT_SPIN: Spin = { id: 4, sectorIndex: 2, offsetRoll: 0.1, turnsRoll: 0.9, teamId: 'team-2' };

vi.useFakeTimers();

const FAST_SPEED = 5;

const ON_SPIN_START = vi.fn();
const ON_SPIN_CANCEL = vi.fn();

const initWheel = (spin: Spin | null, speed = 1): { spinRef: { value: Spin | null } } & ReturnType<typeof useWheelSpin> => {
  const spinRef = shallowRef<Spin | null>(spin);

  const wheel = useWheelSpin({
    getSpin: () => spinRef.value,
    getSpeed: () => speed,
    onSpinStart: ON_SPIN_START,
    onSpinCancel: ON_SPIN_CANCEL,
  });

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

      expect([getSectorAtRotation({ rotation: rotation.value, sectorCount: WHEEL_SECTORS.length }), isAnimated.value]).toEqual([7, false]);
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

      expect([rotation.value > previousRotation, getSectorAtRotation({ rotation: rotation.value, sectorCount: WHEEL_SECTORS.length })]).toEqual([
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

    it('Should report spin path with valid params', async () => {
      const { spinRef, rotation } = initWheel(FAKE_SPIN);
      const fromRotation = rotation.value;

      await spinAgain(spinRef);

      expect(ON_SPIN_START).toHaveBeenCalledWith({ fromRotation, toRotation: rotation.value, durationMs: SPIN_DURATION_MS });
    });

    it('Should start spinning for first spin of game', async () => {
      const { spinRef, phase } = initWheel(null);

      await spinAgain(spinRef);

      expect(phase.value).toBe('spinning');
    });
  });

  // Ускорение админской панели (спека 007, FR-6, AC-4)
  describe('fast wheel', () => {
    it('Should report shortened spin duration', async () => {
      const { spinRef, spinDurationMs } = initWheel(FAKE_SPIN, FAST_SPEED);

      await spinAgain(spinRef);

      expect(spinDurationMs.value).toBe(1200);
    });

    it('Should show result after shortened spin', async () => {
      const { spinRef, phase } = initWheel(FAKE_SPIN, FAST_SPEED);

      await spinAgain(spinRef);
      vi.advanceTimersByTime(1200);

      expect(phase.value).toBe('result');
    });

    it('Should hide wheel after shortened result', async () => {
      const { spinRef, phase } = initWheel(FAKE_SPIN, FAST_SPEED);

      await spinAgain(spinRef);
      vi.advanceTimersByTime(1200 + 400);

      expect(phase.value).toBe('hidden');
    });
  });

  describe('undone spin', () => {
    it('Should place wheel at previous spin without animation', async () => {
      const { spinRef, phase, isAnimated, rotation } = initWheel(NEXT_SPIN);

      spinRef.value = FAKE_SPIN;
      await nextTick();

      expect([phase.value, isAnimated.value, getSectorAtRotation({ rotation: rotation.value, sectorCount: WHEEL_SECTORS.length })]).toEqual([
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

    it('Should report cancel when spin is undone during animation', async () => {
      const { spinRef } = initWheel(FAKE_SPIN);

      await spinAgain(spinRef);
      spinRef.value = FAKE_SPIN;
      await nextTick();

      expect(ON_SPIN_CANCEL).toHaveBeenCalledOnce();
    });

    it('Should not report cancel when spin is undone after wheel stopped', async () => {
      const { spinRef } = initWheel(FAKE_SPIN);

      await spinAgain(spinRef);
      vi.advanceTimersByTime(SPIN_DURATION_MS);
      spinRef.value = FAKE_SPIN;
      await nextTick();

      expect(ON_SPIN_CANCEL).not.toHaveBeenCalled();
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
