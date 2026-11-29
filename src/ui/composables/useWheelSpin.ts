import { ref, watch, type Ref } from 'vue';
import type { Spin } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import { getWheelRotation } from '@/ui/shared/wheelGeometry';
import { RESULT_DURATION_MS, SPIN_DURATION_MS } from '@/ui/shared/wheelTiming';

export type WheelPhase = 'hidden' | 'spinning' | 'result';

type UseWheelSpin = {
  phase: Ref<WheelPhase>;
  rotation: Ref<number>;
  // false — угол ставится мгновенно: первый показ и перезагрузка не повторяют анимацию (спека 004, FR-13)
  isAnimated: Ref<boolean>;
  init: () => void;
  destroy: () => void;
};

// «Барабан крутится» — состояние экрана, а не игры: в правилах нет времени (specs/004-wheel/plan.md)
export const useWheelSpin = ({ getSpin }: { getSpin: () => Spin | null }): UseWheelSpin => {
  const phase = ref<WheelPhase>('hidden');
  const rotation = ref(0);
  const isAnimated = ref(false);
  const tracker: { lastSpinId: number | null; timerIds: ReturnType<typeof setTimeout>[]; stopWatch: (() => void) | null } = {
    lastSpinId: null,
    timerIds: [],
    stopWatch: null,
  };

  const clearTimers = (): void => {
    tracker.timerIds.forEach((timerId) => clearTimeout(timerId));
    tracker.timerIds = [];
  };

  const showInstantly = (spin: Spin | null): void => {
    clearTimers();
    isAnimated.value = false;
    phase.value = 'hidden';

    rotation.value =
      spin === null ? 0 : getWheelRotation({ spin, sectorCount: WHEEL_SECTORS.length, previousRotation: 0 });
  };

  const startSpin = (spin: Spin): void => {
    clearTimers();
    isAnimated.value = true;
    phase.value = 'spinning';

    rotation.value = getWheelRotation({ spin, sectorCount: WHEEL_SECTORS.length, previousRotation: rotation.value });

    tracker.timerIds = [
      setTimeout(() => {
        phase.value = 'result';
      }, SPIN_DURATION_MS),
      setTimeout(() => {
        phase.value = 'hidden';
      }, SPIN_DURATION_MS + RESULT_DURATION_MS),
    ];
  };

  const handleSpin = (spin: Spin | null): void => {
    const spinId = spin?.id ?? null;

    if (spinId === tracker.lastSpinId) {
      return;
    }

    const isNewSpin = spin !== null && (tracker.lastSpinId === null || spin.id > tracker.lastSpinId);

    tracker.lastSpinId = spinId;

    // Отменённое вращение или новый раунд — барабан сразу на месте, без анимации (спека 005, FR-20)
    if (isNewSpin) {
      startSpin(spin);
    } else {
      showInstantly(spin);
    }
  };

  const init = (): void => {
    const spin = getSpin();

    tracker.lastSpinId = spin?.id ?? null;
    showInstantly(spin);
    tracker.stopWatch = watch(getSpin, handleSpin);
  };

  const destroy = (): void => {
    tracker.stopWatch?.();
    tracker.stopWatch = null;
    clearTimers();
  };

  return { phase, rotation, isAnimated, init, destroy };
};
