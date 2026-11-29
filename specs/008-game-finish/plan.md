# 008: План реализации

- **Статус:** Approved <!-- Draft | Approved -->
- **Спека:** [spec.md](./spec.md)

## Подход

- **Места — чистая функция в `game`.** `getStandings` раскладывает команды по общему счёту со «спортивной» делёжкой мест (1, 1, 3). `getPlaceGroups` собирает команды одного места в группу: так поделившие место открываются вместе (FR-4).
- **Сколько мест открыто — в состоянии игры.** Это число групп, открытых снизу: `revealedPlaceCount`. Ведущий увеличивает его действием `revealNextPlace`. Поэтому открытие места отменяется обычной «Отменить» (FR-8), табло видит его по событию `storage`, а после перезагрузки показывает ровно открытое (FR-6).
- **Анимации — по смене показанного, как в шаге 010.** Строка места появляется с анимацией, только когда открывается при уже открытом экране: `<Transition>` без `appear`. Салют и волны конфетти идут, пока открыт победитель.

## Затрагиваемые слои и файлы

| Слой | Файл | Что появляется / меняется |
|---|---|---|
| `game` | `src/game/types.ts` | `revealedPlaceCount` в игре; действие `revealNextPlace`; `version: 6` |
| `game` | `src/game/finish/getStandings.ts` | места по общему счёту |
| `game` | `src/game/finish/getPlaceGroups.ts` | группы команд одного места, сверху вниз |
| `game` | `src/game/applyAction.ts` | `finishGame` → `revealedPlaceCount: 0`; `revealNextPlace` в стадии `finished`; «Новая игра» обнуляет счётчик |
| `game` | `src/game/applySetupAction.ts`, `createInitialState.ts`, `parseGameState.ts` | новое поле и действие |
| `ui` | `src/ui/board/BoardFinish.vue` | экран итогов: логотип, надпись победителя, список мест с пустыми строками |
| `ui` | `src/ui/board/decor/BoardFireworks.vue` | салют: вспышки искр на SVG, по кругу |
| `ui` | `src/ui/board/decor/BoardConfetti.vue` | режим волн: `isRepeating` — конфетти раз в 4 с |
| `ui` | `src/ui/board/BoardScreen.vue` | на стадии `finished` — `BoardFinish` вместо «Игра окончена» |
| `ui` | `src/ui/pult/finished/FinishedView.vue` | таблица мест, победители, «Открыть N-е место» / «Объявить победителя», «Новая игра» |

## Типы и контракты

```ts
// game/finish/getStandings.ts
type Standing = { teamId: string; place: number; total: number };
const getStandings = ({ teams, scores }: { teams: Team[]; scores: Record<string, TeamScore> }): Standing[] => ...;
// по убыванию total; при равенстве — одно место, следующее пропускается (1, 1, 3); внутри места — порядок команд

// game/finish/getPlaceGroups.ts
type PlaceGroup = { place: number; standings: Standing[] };
const getPlaceGroups = (standings: Standing[]): PlaceGroup[] => ...;   // сверху вниз: [0] — первое место

// Группа i открыта, если i >= groups.length − revealedPlaceCount (открываем снизу вверх)
const isPlaceRevealed = ({ groupIndex, groupCount, revealedPlaceCount }: {...}): boolean => ...;

// game/types.ts
type GameState = { version: 6; /* … */ revealedPlaceCount: number };
type GameAction = /* … */ | { type: 'revealNextPlace' };
```

### Действия

| Стадия | Действие | Результат |
|---|---|---|
| `playing` | `finishGame` (как сейчас) | `stage: 'finished'`, `revealedPlaceCount: 0` |
| `finished` | `revealNextPlace`, открыто меньше групп, чем есть | `revealedPlaceCount + 1` |
| `finished` | `revealNextPlace`, всё открыто | без изменений |
| `finished` | `newGame` | подготовка, `revealedPlaceCount: 0` |
| `finished` | `debugQuickStart` | как в шаге 007 |
| прочие | `revealNextPlace` | без изменений |

## Табло: экран итогов (1920 × 1080)

| Зона | Высота |
|---|---|
| Гирлянда | 44 |
| Логотип (уменьшенный, как в раунде) | 160 |
| «Победитель: «…»!» — 80 px, место занято и до объявления, чтобы список не прыгал | 120 |
| Список: до 6 строк по 100 px (место 64 px, название 54…36 px через `FitText`, счёт 64 px) с зазором 12 | 660 |

Строка победителя — золотая, мягко «дышит» (`transform: scale`). Сугробы и ветки остаются (шаг 010, FR-4): список стоит поверх них на своих плашках.

## Ключевые решения

- **Счётчик открытых групп, а не список открытых команд.** Порядок открытия однозначно следует из мест, поэтому в состоянии достаточно одного числа. Его легко проверить и нечему рассогласоваться.
- **Пульт видит всё сразу (Q5).** Таблица на пульте не зависит от `revealedPlaceCount`, только кнопка открытия.
- **Салют и конфетти — пока открыт победитель**, в том числе после перезагрузки табло. Это фон праздника, а не объявление, поэтому FR-6 не нарушается.
- **`version: 6`** — сохранения прежних шагов сбрасываются.

## Влияние на архитектуру

Нет.

## Тест-план

| Критерий | Как проверяем |
|---|---|
| AC-1, AC-2 | `getStandings.test.ts`: 900/500/500/100 → 1, 2, 2, 4; 700/700/300 → 1, 1, 3; все по нулям → все первые |
| AC-3 | `getPlaceGroups.test.ts`, `isPlaceRevealed` — порядок открытия снизу вверх, группы вместе; `applyAction.test.ts` — `revealNextPlace`; вручную |
| AC-4 | вручную |
| AC-5 | вручную |
| AC-6 | `applyAction.test.ts` (каждое открытие меняет состояние); `updateHistory.test.ts` уже покрывает отмену; вручную |
| AC-7 | вручную: 2 и 6 команд с длинными названиями (быстрый старт админской панели), 1920 × 1080 и 1280 × 720 |

## Риски

- **Длинные названия в строке списка.** Название подбирает размер через `FitText` (спека 005, FR-16a), счёт и место фиксированные.
- **Салют нагружает табло.** Это не больше 5 вспышек по 12 искр на CSS-анимациях `transform` и `opacity`, как снег в шаге 010.
