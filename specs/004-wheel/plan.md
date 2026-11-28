# 004: План реализации

- **Статус:** Approved <!-- Draft | Approved -->
- **Спека:** [spec.md](./spec.md)

## Подход

Как и раньше, случайность приходит в действии: пульт генерирует три числа 0…1 (сектор, смещение стрелки внутри сектора, число оборотов), правила сохраняют результат вращения в раунде. Табло и пульт только показывают этот результат.
Состав барабана — данные в `game`. Угол поворота, при котором стрелка указывает на сектор, — чистая функция в `ui` с тестом «угол → сектор» для любых чисел.
Время в правилах не живёт (`docs/architecture.md`, принцип 3), поэтому «барабан крутится» — состояние экрана, а не игры: композабл видит новое вращение (по номеру), запускает анимацию и таймеры фаз. После перезагрузки номер уже известен — анимации нет, сразу итог (FR-13).

## Затрагиваемые слои и файлы

| Слой | Файл | Что появляется / меняется |
|---|---|---|
| `game` | `src/game/types.ts` | `Sector`, `SpinRandom`, `Spin`; `lastSpin` в раунде, `spinCount` в игре, действие `spinWheel`; `version: 3` |
| `game` | `src/game/wheel.ts` | `WHEEL_SECTORS` — 18 секторов по кругу по часовой стрелке |
| `game` | `src/game/round/applyRoundAction.ts` | `spinWheel`: сектор по `sectorRoll`, номер вращения, числа для анимации |
| `game` | `src/game/round/startRound.ts` | `lastSpin: null` в новом раунде |
| `game` | `src/game/createInitialState.ts`, `parseGameState.ts`, `applySetupAction.ts`, `applyAction.ts` | новые поля и действие |
| `ui` | `src/ui/shared/sectorView.ts` | подпись и цвет сектора |
| `ui` | `src/ui/shared/wheelGeometry.ts` | `getWheelRotation`, `getSectorAtRotation` |
| `ui` | `src/ui/shared/wheelTiming.ts` | `SPIN_DURATION_MS = 6000`, `RESULT_DURATION_MS = 2000` |
| `ui` | `src/ui/shared/createSpinRandom.ts` | `Math.random()` × 3 |
| `ui` | `src/ui/composables/useWheelSpin.ts` | фаза `hidden` / `spinning` / `result`, угол, признак анимации |
| `ui` | `src/ui/composables/useSpaceKey.ts` | пробел на пульте (Q2) |
| `ui` | `src/ui/board/BoardWheel.vue` | барабан на SVG поверх табло, стрелка, название сектора после остановки |
| `ui` | `src/ui/board/BoardRound.vue` | подключает `BoardWheel`; «Сектор: …» под номером раунда (FR-11) |
| `ui` | `src/ui/pult/round/RoundView.vue` | «Крутить барабан», «Барабан крутится…», выпавший сектор |

## Типы и контракты

```ts
// game/types.ts
type Sector =
  | { kind: 'points'; value: number }
  | { kind: 'bankrupt' } | { kind: 'zero' } | { kind: 'double' } | { kind: 'plus' }
  | { kind: 'prize' } | { kind: 'greeting' } | { kind: 'snowball' };

type SpinRandom = { sectorRoll: number; offsetRoll: number; turnsRoll: number };

type Spin = {
  id: number;          // = spinCount после вращения: новый id — табло запускает анимацию
  sectorIndex: number; // индекс в WHEEL_SECTORS
  offsetRoll: number;  // где внутри сектора остановится стрелка — одинаково на обоих экранах
  turnsRoll: number;   // сколько полных оборотов
};

type RoundState = { /* …шаг 003… */ lastSpin: Spin | null };
type GameState = { version: 3; /* … */ spinCount: number };
type GameAction = /* … */ | { type: 'spinWheel'; random: SpinRandom };

// game/wheel.ts — по часовой стрелке от стрелки; специальные через один-два сектора очков (FR-2)
const WHEEL_SECTORS: Sector[] = [
  500, БАНКРОТ, 250, 750, ПЛЮС, 300, 1000, ПРИЗ, 200, 600, НОЛЬ, 350, 450, ×2, 100, СНЕЖОК, 400, ПОЗДРАВЛЕНИЕ,
];

// ui/shared/wheelGeometry.ts — углы в градусах по часовой стрелке, стрелка сверху (0°)
const getWheelRotation = (params: {
  spin: Spin;
  sectorCount: number;
  previousRotation: number;  // текущий угол барабана на экране; новый угол всегда больше — крутится вперёд
}): number => ...;
// сектор i занимает [i·w, (i+1)·w), w = 360 / sectorCount;
// стрелка останавливается в точке i·w + w·(0,15 + 0,7·offsetRoll) — не на границе секторов;
// оборотов 4 + ⌊3·turnsRoll⌋ (4–6) плюс доворот до нужного угла

const getSectorAtRotation = ({ rotation, sectorCount }: { rotation: number; sectorCount: number }): number => ...;

// ui/composables/useWheelSpin.ts
type WheelPhase = 'hidden' | 'spinning' | 'result';

const useWheelSpin = ({ getSpin }: { getSpin: () => Spin | null }): {
  phase: Ref<WheelPhase>;
  rotation: Ref<number>;
  isAnimated: Ref<boolean>;   // false — угол ставится мгновенно (первый показ, перезагрузка)
  init: () => void;           // запоминает текущий id без анимации и следит за новыми
  destroy: () => void;        // снимает слежение и таймеры
} => ...;
// новый id → isAnimated, rotation = getWheelRotation(...), phase 'spinning';
// через SPIN_DURATION_MS → 'result'; ещё через RESULT_DURATION_MS → 'hidden'

// ui/composables/useSpaceKey.ts
const useSpaceKey = ({ onSpace, isPaused }: { onSpace: () => void; isPaused: () => boolean }): { init; destroy } => ...;
// keydown пробела (не в поле ввода, не на паузе) → onSpace; preventDefault на keydown и keyup,
// чтобы пробел не «нажал» кнопку с фокусом и не прокрутил страницу
```

`spinWheel` в `applyRoundAction`: только пока раунд идёт; `spinCount + 1`, `lastSpin = { id, sectorIndex: pickIndex(sectorRoll, 18), offsetRoll, turnsRoll }`. Больше ничего не меняет — действие секторов в шаге 005.

## Барабан на табло

- Оверлей поверх всей сцены: затемнение фона и барабан диаметром 960 px (≈ 0,89 высоты — NFR-2) по центру, стрелка сверху.
- SVG `viewBox="-500 -500 1000 1000"`: 18 секторов-клиньев, обод, центр-«ступица». Подписи радиальные, 54 px; длинные («ПОЗДРАВЛЕНИЕ») ужимаются по длине до места в секторе (`textLength`), высота букв остаётся 54 px.
- Вращение — CSS `transform: rotate()` с `transition` 6 с и кривой `cubic-bezier(0.12, 0.6, 0.1, 1)` (быстро разгоняется, долго замедляется). Анимация на видеокарте, без JavaScript в кадре — NFR-3.
- После остановки поверх центра барабана — название сектора 180 px золотом с тенью; через 2 с оверлей плавно исчезает.
- Цвета: сектора очков чередуются красный / зелёный / синий; Банкрот — чёрный, Ноль — серый, ×2 — золотой, Плюс — бирюзовый, Приз — фиолетовый, Поздравление — розовый, Снежок — бело-голубой.

## Ключевые решения

- **«Крутится» — состояние экрана.** Иначе пришлось бы хранить время в игре. Цена: если перезагрузить пульт во время вращения, кнопка станет доступна раньше остановки на табло. Это безопасно: следующее вращение просто начнётся.
- **Номер вращения — сквозной счётчик игры** (`spinCount`), а не номер в раунде: два одинаковых сектора подряд или новый раунд не путают табло.
- **Угол растёт всегда.** Новый угол = текущий + полные обороты + доворот, поэтому барабан всегда крутится вперёд, а не откатывается.
- **Подписи и цвета секторов — в `ui`**, в `game` — только смысл сектора.
- **`version: 3`** — сохранения шага 003 сбрасываются в чистую подготовку.

## Влияние на архитектуру

Нет.

## Тест-план

| Критерий | Как проверяем |
|---|---|
| AC-1 | `wheel.test.ts`: 18 секторов, все номиналы и специальные по одному, между специальными есть очки (по кругу) |
| AC-2 | `applyRoundAction.test.ts`: 18 000 вращений с псевдослучайными числами — каждый сектор 1000 ± 100 |
| AC-3 | `wheelGeometry.test.ts`: для сетки значений `sectorIndex × offsetRoll × turnsRoll × previousRotation` — `getSectorAtRotation(getWheelRotation(...)) === sectorIndex`, угол больше прежнего |
| AC-4 | `applyRoundAction.test.ts` (после конца раунда — без изменений), `useSpaceKey.test.ts`, `useWheelSpin.test.ts` (фаза `spinning`) + вручную |
| AC-5 | `useWheelSpin.test.ts` (фейковые таймеры: 6 с — `result`, ещё 2 с — `hidden`) + вручную |
| AC-6 | вручную |
| AC-7 | `useWheelSpin.test.ts` (init с уже известным вращением — `hidden`, без анимации) + вручную |
| AC-8 | вручную |

## Риски

- **Размытые подписи при вращении.** Во время анимации браузер может растрировать барабан один раз; после остановки текст перерисуется чётко. Если нет — добавим `will-change` только на время вращения.
- **Ужатая «ПОЗДРАВЛЕНИЕ» плохо читается.** Тогда подпись в две строки или короче («ВИДЕО») — решим на проверке вместе с тобой.
