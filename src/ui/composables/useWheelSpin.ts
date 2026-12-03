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
  // Длительность текущего вращения: с ускорением админской панели — короче (спека 007, FR-6)
  spinDurationMs: Ref<number>;
  init: () => void;
  destroy: () => void;
};

// «Барабан крутится» — состояние экрана, а не игры: в правилах нет времени (specs/004-wheel/plan.md)
export type SpinPath = {
  fromRotation: number;
  toRotation: number;
  durationMs: number;
};

type UseWheelSpinParams = {
  getSpin: () => Spin | null;
  // 1 — обычная скорость; больше — быстрее
  getSpeed?: () => number;
  // Барабан пошёл крутиться: откуда, куда и за сколько — по этому пути расписывается треск (спека 009)
  onSpinStart?: (path: SpinPath) => void;
  // Вращение отменили, пока барабан крутился, — треск обрывается (спека 009, FR-5)
  onSpinCancel?: () => void;
};

export const useWheelSpin = ({
  getSpin,
  getSpeed = () => 1,
  onSpinStart = () => undefined,
  onSpinCancel = () => undefined,
}: UseWheelSpinParams): UseWheelSpin => {
  const phase = ref<WheelPhase>('hidden');
  const rotation = ref(0);
  const isAnimated = ref(false);
  const spinDurationMs = ref(SPIN_DURATION_MS);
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
    if (phase.value === 'spinning') {
      onSpinCancel();
    }

    clearTimers();
    isAnimated.value = false;
    phase.value = 'hidden';

    rotation.value =
      spin === null ? 0 : getWheelRotation({ spin, sectorCount: WHEEL_SECTORS.length, previousRotation: 0 });
  };

  const startSpin = (spin: Spin): void => {
    const speed = getSpeed();
    const resultDurationMs = RESULT_DURATION_MS / speed;
    const fromRotation = rotation.value;

    clearTimers();
    spinDurationMs.value = SPIN_DURATION_MS / speed;
    isAnimated.value = true;
    phase.value = 'spinning';

    rotation.value = getWheelRotation({ spin, sectorCount: WHEEL_SECTORS.length, previousRotation: fromRotation });
    onSpinStart({ fromRotation, toRotation: rotation.value, durationMs: spinDurationMs.value });

    tracker.timerIds = [
      setTimeout(() => {
        phase.value = 'result';
      }, spinDurationMs.value),
      setTimeout(() => {
        phase.value = 'hidden';
      }, spinDurationMs.value + resultDurationMs),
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

    if (phase.value === 'spinning') {
      onSpinCancel();
    }
  };

  return { phase, rotation, isAnimated, spinDurationMs, init, destroy };
};
