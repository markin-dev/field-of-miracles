# 006: План реализации

- **Статус:** Approved <!-- Draft | Approved -->
- **Спека:** [spec.md](./spec.md) (ревизия 5)

## Подход

- **Две новые фазы хода**, как `letter` и `cell` в шаге 005: `prize` (ждём выбора команды) и `snowball` (ждём соперника). Пока фаза не сменилась, буква, клетка и слово не принимаются, а пульт показывает только кнопки выбора. Правила остаются одной таблицей «фаза × действие» в `applyRoundAction`.
- **Призы бесконечные (ревизия 2):** никаких счётчиков. «Приз» всегда ведёт в фазу выбора; после отказа буква стоит 1000.
- **Кто забрал приз и куда попал снежок — в раунде.** `prizeTeamIds` нужен табло для «Приз!» в карточке. `lastSnowball` нужен подсказке ведущему: «забрали 300 у «Шишек»» или «бросать не в кого». В шаге 010 по нему же можно будет сделать эффект.
- **«Поздравление» убирается из состава барабана (ревизия 3).** Геометрия, подписи и цвета барабана считаются по длине `WHEEL_SECTORS`, поэтому 17 секторов получаются без другого кода.
- **Отмена — без нового кода.** Всё это часть состояния игры, а стопка отмен хранит состояния целиком (шаг 005).

## Затрагиваемые слои и файлы

| Слой | Файл | Что появляется / меняется |
|---|---|---|
| `game` | `src/game/wheel.ts` | без «Поздравления»: 17 секторов |
| `game` | `src/game/types.ts` | `Sector` без `greeting`; фазы `prize`, `snowball`; `prizeTeamIds`, `lastSnowball` в раунде; действия `takePrize`, `declinePrize`, `throwSnowball`; `version: 5` |
| `game` | `src/game/config.ts` | `prizeLetterValue: 1000`, `snowballAmount: 300`, `snowballLetterValue: 350` для начисления и подсказки при снежке без цели (ревизия 5) |
| `game` | `src/game/applySetupAction.ts`, `applyAction.ts` | новые действия раунда (в подготовке и после игры — без изменений) |
| `game` | `src/game/round/applyRoundAction.ts` | правила по таблице ниже |
| `game` | `src/game/round/startRound.ts` | `prizeTeamIds: []`, `lastSnowball: null` |
| `game` | `src/game/createInitialState.ts`, `parseGameState.ts` | новые поля, `version: 5` |
| `ui` | `src/ui/shared/getTurnHint.ts` | подсказки для приза и снежка (спека, FR-10); заглушка «крутит снова» шага 005 убирается |
| `ui` | `src/ui/shared/sectorView.ts` | без подписи и цвета «Поздравления» |
| `ui` | `src/ui/pult/round/RoundView.vue` | «Забрать приз» / «Отказаться», кнопки соперников со снежком |
| `ui` | `src/ui/board/BoardTeamStrip.vue`, `BoardRound.vue` | «Приз!» вместо очков раунда (`prizeTeamIds`) |

## Типы и контракты

```ts
// game/types.ts
type TurnPhase = 'spin' | 'letter' | 'cell' | 'prize' | 'snowball';

type Snowball = { fromTeamId: string; targetTeamId: string; amount: number };

type RoundState = {
  /* … */
  prizeTeamIds: string[];          // забрали приз в этом раунде (они же в eliminatedTeamIds)
  lastSnowball: Snowball | null;   // последний снежок; сбрасывается при вращении
};

type GameState = { version: 5; /* … */ };

type GameAction =
  /* … */
  | { type: 'takePrize' }
  | { type: 'declinePrize' }
  | { type: 'throwSnowball'; targetTeamId: string };
```

### Правила хода — новые строки таблицы шага 005

| Фаза | Действие | Результат |
|---|---|---|
| `spin` | `spinWheel` → Приз | `lastSpin`, фаза `prize` |
| `spin` | `spinWheel` → Снежок, у других есть очки раунда | `lastSpin`, `lastSnowball: null`, фаза `snowball` |
| `spin` | `spinWheel` → Снежок, бросать не в кого | `lastSpin`, `lastSnowball: null`, фаза `letter` |
| `prize` | `takePrize` | команда — в `prizeTeamIds` и выбывшие; ход следующей, фаза `spin`; никого не осталось → `finishRound` без победителя |
| `prize` | `declinePrize` | фаза `letter` |
| `letter` | `nameLetter` на «Призе» | как сектор очков с номиналом 1000 |
| `letter` | `nameLetter` на «Снежке» без цели | как сектор очков с номиналом 350 |
| `snowball` | `throwSnowball`, соперник — другая команда с очками раунда | у соперника −min(300, его очки), у ходящей +столько же; `lastSnowball`; фаза `spin` |
| `snowball` | `throwSnowball` в себя, в несуществующую команду или в команду с 0 | без изменений |
| `prize`, `snowball` | `nameLetter`, `openCell`, `guessWord` | без изменений |
| любая | `passTurn`, `revealWord` | как в шаге 005 |

## Ключевые решения

- **Забравшая приз — в `eliminatedTeamIds`.** Переход хода, «никого не осталось» и приглушение карточки уже работают по выбывшим (шаг 003). `prizeTeamIds` нужен только чтобы написать «Приз!».
- **Снежок в выбывших можно (Q3)**: проверяются только «другая команда» и «очки раунда > 0».
- **`version: 5`** — сохранения прежних шагов сбрасываются.

## Влияние на архитектуру

Нет.

## Тест-план

| Критерий | Как проверяем |
|---|---|
| AC-2 | `applyRoundAction.test.ts`: в фазе `prize` буква, клетка и слово без изменений |
| AC-3, AC-4 | `applyRoundAction.test.ts`: `takePrize`; последняя команда → раунд без победителя; `finishRound.test.ts` уже покрывает перенос очков выбывших |
| AC-5 | `applyRoundAction.test.ts`: `declinePrize` и буква за 1000 |
| AC-7 | `applyRoundAction.test.ts`: снежок 500 → 200/+300, 120 → 0/+120, общий счёт не меняется |
| AC-8 | `applyRoundAction.test.ts` проверяет +700 за две открытые клетки и переход хода при промахе. `getTurnHint.test.ts` проверяет подсказку про 350 очков |
| AC-9 | `updateHistory`/`useGame` уже покрывают отмену любого действия; плюс тест, что `takePrize` и `throwSnowball` возвращают новое состояние (попадают в стопку) |
| AC-10 | `getTurnHint.test.ts` по всем подсказкам FR-10; вручную |
| AC-11 | `BoardTeamStrip.test.ts` («Приз!»); вручную при 1920 × 1080 |
| AC-12 | `wheel.test.ts` (17 секторов, состав без `greeting`, соседние сектора очков разного цвета — `sectorView.test.ts`); вручную |

## Риски

- **«Приз!» с 6 командами не влезет в карточку.** Это одно короткое слово вместо «+N в раунде», так что места нужно не больше.
- **Ведущий нажал «Забрать приз» по ошибке.** Помогает «Отменить» (FR-13): возвращает и приз, и ход.
