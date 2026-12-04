# 007: План реализации

- **Статус:** Approved <!-- Draft | Approved -->
- **Спека:** [spec.md](./spec.md)

## Подход

- **Отладочные действия над игрой — обычные действия.** Быстрый старт, выбор вопроса, последний раунд, очки, ход, буквы — новые `GameAction` с префиксом `debug`. Их обрабатывает чистая функция в `game/debug/`. Пульт отправляет их через тот же `dispatch`, поэтому стопка отмен (FR-3), сохранение и синхронизация с табло работают без нового кода.
- **Выпадение сектора — обычное `spinWheel`.** Пульт подставляет `sectorRoll` середины выбранного сектора, остальные числа случайные. В правилах ничего не меняется (FR-5).
- **Барабан в статике и ускорение — настройки экрана, а не игры.** Они лежат в `localStorage` отдельным ключом `field-of-miracles:debug`. Пульт их пишет, табло читает по событию `storage`, как состояние игры. Состояние игры их не содержит, поэтому отмена их не касается.
- **Метка проверяется один раз при открытии пульта:** `isDebugMode(location.search)`. Без метки пульт сбрасывает отладочные настройки в «выключено» (FR-13), а панель не рендерится (FR-1).

## Затрагиваемые слои и файлы

| Слой | Файл | Что появляется / меняется |
|---|---|---|
| `game` | `src/game/types.ts` | действия `debugQuickStart`, `debugSetQuestion`, `debugMakeLastRound`, `debugSetScore`, `debugSetTurn`, `debugOpenAllButOne` |
| `game` | `src/game/debug/applyDebugAction.ts` | отладочные действия над игрой (таблица ниже) |
| `game` | `src/game/applyAction.ts`, `applySetupAction.ts` | маршрутизация: быстрый старт — в любой стадии, остальное — только во время игры |
| `ui` | `src/ui/shared/isDebugMode.ts` | есть ли `debug` в параметрах адреса |
| `ui` | `src/ui/shared/createSectorSpinRandom.ts` | случайность вращения, которое остановится на нужном секторе |
| `ui` | `src/ui/composables/useDebugSettings.ts` | `{ isWheelShown, isFast }` в `localStorage`: чтение, подписка, запись, сброс |
| `ui` | `src/ui/composables/useWheelSpin.ts` | длительности вращения и результата делятся на коэффициент скорости (`getSpeed`) |
| `ui` | `src/ui/board/BoardWheel.vue` | фаза `static` — барабан виден без надписи результата; длительность вращения — пропсом |
| `ui` | `src/ui/board/BoardRound.vue` | статичный барабан и скорость — из `useDebugSettings` |
| `ui` | `src/ui/pult/debug/DebugPanel.vue` | панель «Отладка» (`<details>`): барабан, сектора, быстрые переходы, очки, ход, буквы |
| `ui` | `src/ui/pult/debug/debugTeams.ts` | наборы для быстрого старта: 2–4 коротких названия, 5 названий предельной длины или 6 длинных |
| `ui` | `src/ui/pult/PultScreen.vue` | панель по метке, сброс настроек без метки |
| `ui` | `src/ui/pult/round/RoundView.vue` | `useWheelSpin` с той же скоростью, что у табло, — иначе кнопки пульта разблокируются не вовремя |

## Типы и контракты

```ts
// game/types.ts — новые действия
| { type: 'debugQuickStart'; teamNames: string[]; random: RoundRandom }
| { type: 'debugSetQuestion'; questionIndex: number }
| { type: 'debugMakeLastRound' }
| { type: 'debugSetScore'; teamId: string; score: TeamScore }
| { type: 'debugSetTurn'; teamId: string }
| { type: 'debugOpenAllButOne'; roll: number }   // случайность — от пульта (docs/architecture.md, принцип 3)

// ui/composables/useDebugSettings.ts
type DebugSettings = { isWheelShown: boolean; isFast: boolean };
const useDebugSettings = (): {
  settings: Ref<DebugSettings>;
  update: (changes: Partial<DebugSettings>) => void;  // пишет в localStorage
  reset: () => void;                                   // оба выключены
  init: () => void;
  destroy: () => void;
} => ...;
export const DEBUG_STORAGE_KEY = 'field-of-miracles:debug';
export const DEBUG_SPEED = 5;

// ui/composables/useWheelSpin.ts
useWheelSpin({ getSpin, getSpeed }: { getSpin: () => Spin | null; getSpeed: () => number })  // 1 — обычно, 5 — ускорение

// ui/shared/createSectorSpinRandom.ts
const createSectorSpinRandom = (sectorIndex: number): SpinRandom => ...;  // sectorRoll — середина сектора
```

### Отладочные действия (`applyDebugAction`)

| Действие | Когда | Результат |
|---|---|---|
| `debugQuickStart` | всегда | новая игра: команды с этими названиями, тестовые вопросы, раундов по умолчанию; сразу `startGame` с `random` |
| `debugSetQuestion` | идёт раунд, индекс есть в наборе | раунд заново с этим вопросом: ход у той же команды, фаза `spin`, буквы и выбывшие пусты, очки раунда у всех 0; вопрос помечен сыгранным вместо прежнего |
| `debugMakeLastRound` | идёт игра | `roundCount = currentRound` |
| `debugSetScore` | идёт игра, команда есть | очки команды = `score` (целые, не меньше 0) |
| `debugSetTurn` | идёт раунд, команда есть и не выбыла | ход у неё, фаза `spin` |
| `debugOpenAllButOne` | идёт раунд, закрытых букв ≥ 2 | все закрытые буквы, кроме одной (`pickIndex(roll)`), — в названные; очки, ход и фаза не меняются |
| прочее | — | состояние без изменений |

«Самый длинный ответ» и список вопросов с длиной — подготовка на пульте (`countLetterCells` по ответу), действие одно — `debugSetQuestion`.

## Ключевые решения

- **Действия `debug*` в `game`, а не прямая запись состояния с пульта.** Так соблюдается принцип «состояние меняется только через `applyAction`», работает отмена, а отладочные правила можно тестировать. Без метки пульт эти действия просто не отправляет.
- **Отдельный ключ хранилища для настроек экрана.** Если положить их в состояние игры, отмена откатывала бы «показать барабан», а сохранение игры зависело бы от отладки.
- **Статичный барабан — только во время раунда.** Барабан живёт в `BoardRound`, а на заставке рассматривать его незачем.
- **Скорость читают и табло, и пульт.** Пульт по `useWheelSpin` решает, когда барабан остановился, и только тогда открывает кнопки. Если пульт не знает об ускорении, кнопки откроются на 6 с позже табло.

## Влияние на архитектуру

В `docs/architecture.md`, раздел «Состояние и окна», добавится строка: «Отладочные настройки экрана (барабан в статике, ускорение) — отдельный ключ `localStorage`, только при метке `?debug`. Пульт без метки их сбрасывает». Других изменений нет.

## Тест-план

| Критерий | Как проверяем |
|---|---|
| AC-1 | `isDebugMode.test.ts`; вручную |
| AC-2 | `useDebugSettings.test.ts` (запись, подписка, сброс); вручную |
| AC-3 | `createSectorSpinRandom.test.ts`: для каждого сектора `spinWheel` попадает в него; вручную |
| AC-4 | `useWheelSpin.test.ts`: при скорости 5 фазы сменяются через 1,2 с и 0,4 с |
| AC-5…AC-9 | `applyDebugAction.test.ts` по таблице; подтверждение быстрого старта — вручную |
| AC-10 | `applyDebugAction.test.ts`: каждое действие возвращает новое состояние (попадает в стопку отмен); `useGame.test.ts` уже покрывает отмену |
| AC-11 | `useDebugSettings.test.ts`: `reset` выключает оба |

## Риски

- **Ускорение осталось включённым к празднику.** Пульт без метки сбрасывает его при открытии (FR-13). Если табло открыто раньше пульта, оно получит сброс по событию `storage`, как только откроется пульт.
- **Быстрый старт затёр настоящую игру.** Помогают подтверждение и «Отменить»: идущая игра остаётся в стопке отмен.
