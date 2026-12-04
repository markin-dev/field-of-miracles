# 005: План реализации

- **Статус:** Approved <!-- Draft | Approved -->
- **Спека:** [spec.md](./spec.md) (ревизия 6)

## Подход

- **Фаза хода** в раунде: `spin` (ждём вращения) → по сектору `letter` (ждём букву или слово) или `cell` (ждём номер клетки или слово) → снова `spin`. Действие, не подходящее фазе, ничего не меняет — так «сначала крутить» и «слово только после вращения» держатся правилами, а пульт лишь не показывает лишние кнопки.
- **Сектор срабатывает в момент вращения** (Банкрот, Ноль — автоматически, Q1). Интригу держит экран: пока барабан крутится, табло и пульт показывают **состояние до вращения**. Композабл `useRevealedState` запоминает прежнее состояние, когда видит новое вращение, и отдаёт его, пока фаза барабана `spinning`. Барабан при этом крутится по настоящему состоянию.
- **Очки** — `scores` в состоянии игры: общий счёт и очки раунда каждой команды. Конец раунда (`finishRound`) один на все случаи: бонус победителю, перенос очков раунда в общий счёт.
- **Отмена** — стопка прежних состояний рядом с состоянием (`docs/architecture.md`, «Состояние и окна»). Правило «что кладём в стопку» — чистая функция в `game`; хранение и кнопка — в `ui`. Табло стопку не читает: ему достаточно самого состояния.

## Затрагиваемые слои и файлы

| Слой | Файл | Что появляется / меняется |
|---|---|---|
| `game` | `src/game/types.ts` | `TurnPhase`, `TeamScore`; `phase` в раунде, `teamId` во вращении, `scores` в игре; действие `openCell`; `version: 4` |
| `game` | `src/game/config.ts` | `wordBonus: 1000`, `doubleMinimum: 300`, `historyLimit: 50`, `plusLetterValue: 300` |
| `game` | `src/game/round/applyRoundAction.ts` | действия по фазам и секторам (таблица ниже) |
| `game` | `src/game/round/finishRound.ts` | итог раунда, бонус, перенос очков |
| `game` | `src/game/round/countLetterCells.ts` | сколько клеток откроет буква |
| `game` | `src/game/round/getCellLetter.ts` | буква клетки по номеру (нумерация как в `getWordCells`) |
| `game` | `src/game/round/startRound.ts` | `phase: 'spin'` |
| `game` | `src/game/applySetupAction.ts`, `applyAction.ts` | очки всем по 0 при старте, сброс при новой игре, `openCell` |
| `game` | `src/game/updateHistory.ts` | новая стопка отмен после действия |
| `game` | `src/game/parseGameState.ts`, `createInitialState.ts` | новые поля |
| `ui` | `src/ui/composables/useGame.ts` | `history`, `canUndo`, `undo`; стопка в `localStorage` отдельным ключом |
| `ui` | `src/ui/composables/useWheelSpin.ts` | вращение с меньшим номером (отмена) — без анимации, сразу на место |
| `ui` | `src/ui/composables/useRevealedState.ts` | состояние до вращения, пока барабан крутится |
| `ui` | `src/ui/composables/useUndoKey.ts` | Ctrl+Z (и Ctrl+Я в русской раскладке — по коду клавиши) |
| `ui` | `src/ui/shared/getTurnHint.ts` | подсказка ведущему по фазе и сектору, номинал «Плюса» из конфига |
| `ui` | `src/ui/shared/WordCells.vue` | номера на закрытых клетках на табло (`isNumbered`); клик по закрытой клетке на пульте (`isSelectable`) |
| `ui` | `src/ui/board/BoardRound.vue` | показывает `useRevealedState`; номера клеток в фазе `cell`; раскладка зон |
| `ui` | `src/ui/board/BoardTeamStrip.vue` | общий счёт и очки раунда в карточке |
| `ui` | `src/ui/pult/round/RoundView.vue` | подсказка, кнопки по фазе, очки, клетки для «Плюса» |
| `ui` | `src/ui/pult/PultScreen.vue` | «Отменить» в шапке во время игры, Ctrl+Z |

## Типы и контракты

```ts
// game/types.ts
type TurnPhase = 'spin' | 'letter' | 'cell';
type TeamScore = { total: number; round: number };

type Spin = { /* …шаг 004… */ teamId: string };   // кто крутил — для подсказки «Банкрот у «…»»
type RoundState = { /* … */ phase: TurnPhase };
type GameState = { version: 4; /* … */ scores: Record<string, TeamScore> };
type GameAction = /* … */ | { type: 'openCell'; cellNumber: number };

// game/round/finishRound.ts
const finishRound = ({ state, outcome }: { state: GameState; outcome: RoundOutcome }): GameState => ...;
// победителю +wordBonus к очкам раунда; затем у всех total += round, round = 0; outcome записывается в раунд

// game/updateHistory.ts
const updateHistory = ({ history, previous, next }: {
  history: GameState[];
  previous: GameState;
  next: GameState;
}): GameState[] => ...;
// next === previous → history (действие ничего не изменило — отменять нечего);
// next в подготовке или previous в подготовке (старт игры) → [] (FR-21);
// иначе [...history, previous], не длиннее historyLimit

// ui/composables/useGame.ts
const useGame = (): {
  state; dispatch; init; destroy;
  canUndo: Ref<boolean>;
  undo: () => void;        // state = последний из стопки; стопка без него; оба значения сохраняются
} => ...;

// ui/composables/useRevealedState.ts
const useRevealedState = ({ getState, isSpinning }: {
  getState: () => GameState;
  isSpinning: () => boolean;
}): Ref<GameState> => ...;
// watch(getState): spinCount вырос → запомнить прежнее состояние, иначе забыть;
// отдаёт запомненное, пока isSpinning(), иначе — текущее

// ui/shared/getTurnHint.ts
const getTurnHint = ({ state }: { state: GameState }): string => ...;
// 'Крутите барабан' | 'Назовите букву или слово — 500 за каждую букву' | '… — очки раунда ×2, при нуле — 300' |
// 'Назовите номер клетки или слово. За каждую открытую клетку — 300 очков' | …
```

### Правила хода (`applyRoundAction`), всё — пока раунд не закончен

| Фаза | Действие | Результат |
|---|---|---|
| `spin` | `spinWheel` → очки / ×2 | `lastSpin`, фаза `letter` |
| `spin` | `spinWheel` → Плюс | `lastSpin`, фаза `cell` |
| `spin` | `spinWheel` → Банкрот | `lastSpin`, очки раунда команды 0, ход следующей, фаза `spin` |
| `spin` | `spinWheel` → Ноль | `lastSpin`, ход следующей, фаза `spin` |
| `spin` | `spinWheel` → Приз / Поздравление / Снежок | `lastSpin`, фаза `spin` (крутит снова, Q5) |
| `letter` | `nameLetter`, буква есть, сектор очков | +номинал × клеток к очкам раунда, фаза `spin`; слово открыто → `finishRound` |
| `letter` | `nameLetter`, буква есть, ×2 | очки раунда × 2 (0 → 300), фаза `spin`; слово открыто → `finishRound` |
| `letter` | `nameLetter`, буквы нет | ход следующей, фаза `spin` |
| `cell` | `openCell`, клетка закрыта | буква клетки — в названные, +300 × число клеток с этой буквой к очкам раунда, фаза `spin`; слово открыто → `finishRound` |
| `letter`, `cell` | `guessWord` верно | применить выпавший сектор один раз к очкам раунда и передать результат в `finishRound` для начисления бонуса |
| `letter`, `cell` | `guessWord` неверно | выбывает, ход следующей, фаза `spin`; никого не осталось → `finishRound` без победителя |
| любая | `passTurn` | ход следующей, фаза `spin` |
| любая | `revealWord` | `finishRound` без победителя |
| прочие сочетания | — | состояние без изменений |

## Табло: раскладка (1920 × 1080)

| Зона | Было | Стало |
|---|---|---|
| Шапка | 170 | 170 |
| Вопрос / итог | 196 | 180 |
| Слово | 380 | 270 — два ряда клеток ≥ 90 px; 20 букв всегда помещаются в два ряда |
| Команды | 150 | 260 — название 54 px (до 2 строк), общий счёт 72 px, «+350 в раунде» 54 px |
| Алфавит | 76 | 70 |

## Ключевые решения

- **Сектор срабатывает сразу, интрига — на экране** (см. «Подход»). Альтернатива «применять после остановки» потребовала бы второго действия и времени в правилах.
- **Стопка отмен — отдельный ключ хранилища** (`field-of-miracles:history`). Табло его не читает, а состояние для табло остаётся маленьким.
- **Отмена вращения** уменьшает номер последнего вращения. `useWheelSpin` анимирует только вращение с номером больше виденного; меньший номер — мгновенно на место (FR-20, AC-10).
- **«Плюс» добавляет букву клетки в названные** — так открываются все такие клетки, и буква приглушается в алфавите табло, как при обычном угадывании.
- **Бонус за слово — в очки раунда перед переносом**, а не сразу в общий счёт: итог раунда считается в одном месте.
- **`version: 4`** — сохранения шага 004 сбрасываются.

## Влияние на архитектуру

Нет: стопка отмен на пульте уже описана в `docs/architecture.md`. Уточню там одну строку: стопка хранится в `localStorage` отдельным ключом и переживает перезагрузку.

## Тест-план

| Критерий | Как проверяем |
|---|---|
| AC-1, AC-8 | `applyRoundAction.test.ts`: буква и слово в фазе `spin` не меняют состояние; в `letter` / `cell` — меняют |
| AC-2…AC-6 | `applyRoundAction.test.ts` по строкам таблицы правил хода; `countLetterCells.test.ts`, `getCellLetter.test.ts` |
| AC-3 | `getTurnHint.test.ts` проверяет 300 очков при нуле в подсказке для ×2 |
| AC-7 | `finishRound.test.ts` |
| AC-16 | `applyRoundAction.test.ts` проверяет все доступные для слова сектора, ×2 при нуле и положительном счёте, а также неверный ответ |
| AC-9 | `updateHistory.test.ts`, `useGame.test.ts` (отмена, несколько отмен, после перезагрузки, после новой игры) |
| AC-10 | `useWheelSpin.test.ts`: вращение с меньшим номером — фаза `hidden`, без анимации |
| AC-11 | `getTurnHint.test.ts` + вручную |
| AC-12 | `useRevealedState.test.ts`: во время вращения — прежнее состояние, после — новое; отмена во время вращения — сразу новое |
| AC-13 | вручную |
| AC-15 | `applyRoundAction.test.ts` проверяет очки за одну и две клетки и итог раунда после последней клетки. `getTurnHint.test.ts` проверяет номинал в подсказке |

## Риски

- **Пульт перезагрузили во время вращения** — он сразу покажет итог (как и табло в шаге 004). Табло при этом сохраняет интригу, только если его не перезагружали.
- **Три строки названия команды** при очень широких буквах не влезут в 260 px — тогда уменьшим общий счёт до 64 px.
