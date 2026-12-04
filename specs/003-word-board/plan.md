# 003: План реализации

- **Статус:** Approved <!-- Draft | Approved -->
- **Спека:** [spec.md](./spec.md) (ревизия 2)

## Подход

Раунд — часть того же `GameState`, его меняют новые действия в том же `applyAction`. Открытые клетки не хранятся: клетка открыта, если её буква названа или раунд закончен. Так нельзя получить «открытую клетку, которую никто не называл», а отмена (шаг 005) останется простой.
Случайность (вопрос и начинающая команда) приходит в действии как пара чисел от 0 до 1, которые генерирует пульт. Правила выбирают по ним из ещё не сыгранных вопросов и ещё не начинавших команд — это тестируется без всякой случайности.
Раскладка слова на табло (размер клетки, переносы по словам) — чистая функция с тестами. Компоненты только рисуют её результат.

## Затрагиваемые слои и файлы

| Слой | Файл | Что появляется / меняется |
|---|---|---|
| `game` | `src/game/types.ts` | `RoundState`, `RoundOutcome`, `RoundRandom`; стадия `finished`; новые действия; `version: 2` |
| `game` | `src/game/round/alphabet.ts` | `ALPHABET` — 32 буквы без Ё |
| `game` | `src/game/round/normalizeLetter.ts` | буква → верхний регистр, Ё → Е |
| `game` | `src/game/round/pickIndex.ts` | число 0…1 и длина → индекс |
| `game` | `src/game/round/getNextTeamId.ts` | следующая не выбывшая команда по кругу или `null` |
| `game` | `src/game/round/isWordOpened.ts` | все буквы ответа названы |
| `game` | `src/game/round/startRound.ts` | новый раунд: вопрос и начинающая команда из ещё не использованных |
| `game` | `src/game/round/applyRoundAction.ts` | буква, передача хода, слово целиком, досрочное открытие |
| `game` | `src/game/round/getWordCells.ts` | ответ + названные буквы → слова из клеток с номерами и признаком «открыта» |
| `game` | `src/game/applyAction.ts` | разбор по стадиям: подготовка → `applySetupAction`, игра → раунд / следующий раунд / завершение |
| `game` | `src/game/applySetupAction.ts` | действия подготовки (вынесены из `applyAction`), `startGame` теперь начинает раунд 1 |
| `game` | `src/game/createInitialState.ts`, `parseGameState.ts` | новые поля |
| `ui` | `src/ui/shared/createRoundRandom.ts` | `Math.random()` для действия |
| `ui` | `src/ui/shared/WordCells.vue` | слово клетками; на табло закрытые клетки пустые, на пульте — бледная буква и номер |
| `ui` | `src/ui/composables/useLetterKeys.ts` | буквы с клавиатуры (Q1) |
| `ui` | `src/ui/board/getWordLayout.ts` | размер клетки и строки так, чтобы слово целиком влезло в область |
| `ui` | `src/ui/board/BoardTitle.vue` | проп `isCompact` — маленькое название в углу (Q3) |
| `ui` | `src/ui/board/BoardRound.vue` | раунд на табло: шапка, вопрос или итог, слово, команды, алфавит |
| `ui` | `src/ui/board/BoardTeamStrip.vue` | команды в ряд: ходящая выделена, выбывшие приглушены и зачёркнуты |
| `ui` | `src/ui/board/BoardAlphabet.vue` | алфавит, названные буквы приглушены (Q4) |
| `ui` | `src/ui/board/BoardScreen.vue` | заставка / раунд / «Игра окончена» по стадии |
| `ui` | `src/ui/pult/round/RoundView.vue` | раунд на пульте (заменяет `game/GameView.vue`), ответ только клетками в поле с показом по наведению |
| `ui` | `src/ui/pult/round/PultAlphabet.vue` | 32 кнопки, названные недоступны |
| `ui` | `src/ui/pult/finished/FinishedView.vue` | «Игра окончена» и «Новая игра» |
| `ui` | `src/ui/pult/NewGameButton.vue` | «Новая игра» с подтверждением (общая для раунда и конца игры) |
| `ui` | `src/ui/pult/PultScreen.vue` | выбор экрана по стадии; клавиатура на паузе, пока открыто подтверждение |

## Типы и контракты

```ts
// game/types.ts
type RoundOutcome = { kind: 'won'; teamId: string } | { kind: 'noWinner' };

type RoundState = {
  questionIndex: number;        // индекс в questionSet.questions
  currentTeamId: string;
  eliminatedTeamIds: string[];
  namedLetters: string[];       // нормализованы: Ё хранится как Е
  outcome: RoundOutcome | null; // null — раунд идёт; не null — слово открыто целиком
};

// Пара чисел 0…1 от пульта: в game нет Math.random (docs/architecture.md, принцип 3)
type RoundRandom = { questionRoll: number; teamRoll: number };

type GameStage = 'setup' | 'playing' | 'finished';

type GameState = {
  version: 2;                       // формат изменился — сохранения шага 002 сбрасываются
  // …поля шага 002…
  round: RoundState | null;
  playedQuestionIndexes: number[];  // FR-1: без повторов в игре
  startedTeamIds: string[];         // FR-2: кто уже начинал в текущем круге
};

type GameAction =
  | /* действия подготовки шага 002 */
  | { type: 'startGame'; random: RoundRandom }      // теперь сразу начинает раунд 1
  | { type: 'nameLetter'; letter: string }
  | { type: 'passTurn' }
  | { type: 'guessWord'; isCorrect: boolean }
  | { type: 'revealWord' }                          // досрочно, без победителя
  | { type: 'nextRound'; random: RoundRandom }
  | { type: 'finishGame' }
  | { type: 'newGame' };

// game/round/startRound.ts
const startRound = ({ state, random }: { state: GameState; random: RoundRandom }): GameState => ...;
// вопрос — pickIndex(questionRoll) из несыгранных; команда — pickIndex(teamRoll) из ещё не начинавших,
// если начинали все — круг начинается заново

// game/round/getNextTeamId.ts
const getNextTeamId = (params: { teams: Team[]; currentTeamId: string; eliminatedTeamIds: string[] }): string | null => ...;

// game/round/getWordCells.ts
type WordCell =
  | { kind: 'letter'; number: number; letter: string; isOpen: boolean } // letter — как в ответе (Ё остаётся Ё)
  | { kind: 'hyphen' };

const getWordCells = ({ answer, namedLetters, isRevealed }: {
  answer: string;
  namedLetters: string[];
  isRevealed: boolean;
}): WordCell[][] => ...; // слова по пробелам; номера клеток сквозные, считаются только буквы

// ui/board/getWordLayout.ts
type WordLayout = { cellSize: number; lines: number[][] }; // lines — индексы слов в каждой строке

const getWordLayout = (params: {
  wordLengths: number[];   // клеток в каждом слове
  areaWidth: number;
  areaHeight: number;
  maxCellSize: number;     // 150
  minCellSize: number;     // 90 — NFR-1
}): WordLayout => ...;
// от большего размера к меньшему: слова жадно раскладываются по строкам (слово не рвётся),
// первый размер, при котором всё влезает по ширине и высоте, — ответ

// ui/composables/useLetterKeys.ts
const useLetterKeys = ({ onLetter, isPaused }: {
  onLetter: (letter: string) => void;
  isPaused: () => boolean;
}): { init: () => void; destroy: () => void } => ...;
// keydown: русская буква без Ctrl/Alt/Meta, фокус не в поле ввода, не на паузе → onLetter(normalizeLetter(key))
```

Правила хода (`applyRoundAction`), всё только пока `outcome === null`:

| Действие | Результат |
|---|---|
| `nameLetter`, буква уже названа или не из алфавита | состояние без изменений |
| `nameLetter`, буква есть в ответе | буква в `namedLetters`; если открыты все буквы — `outcome: won` ходящей команды |
| `nameLetter`, буквы нет | буква в `namedLetters`, ход — `getNextTeamId` (если других нет — остаётся) |
| `passTurn` | ход — `getNextTeamId` |
| `guessWord`, верно | `outcome: won` ходящей команды |
| `guessWord`, неверно | команда в `eliminatedTeamIds`; ход — следующей; если не осталось никого — `outcome: noWinner` |
| `revealWord` | `outcome: noWinner` |

`nextRound` — только при законченном раунде и `currentRound < roundCount`; `finishGame` — только при законченном последнем раунде. В стадии `finished` работает только `newGame`. `newGame` очищает раунд, сыгранные вопросы и круг начинающих.

## Раскладка табло (сцена 1920 × 1080)

| Зона | Высота | Что внутри |
|---|---|---|
| Шапка | ~130 px | маленькое название с табличкой слева, «Раунд 2 из 5» справа |
| Вопрос или итог | до ~200 px | вопрос 56 px, до 3 строк; после конца раунда — итог 80 px золотом |
| Слово | остальное (~430 px) | `getWordLayout` в области 1880 × 430: клетки 90–150 px |
| Команды | ~150 px | до 6 карточек в ряд, названия 54 px, до 2 строк |
| Алфавит | ~70 px | 32 буквы по 54 px в одну строку |

Ответ из 20 букв одним словом: (1880 − 19 × 4) / 20 = 90,2 px — проходит по NFR-1 при зазоре 4 px. Зазор между клетками — 5 % размера клетки (с округлением вниз), но не меньше 4 px; между словами — половина клетки.

## Ключевые решения

- **Открытые клетки выводятся, а не хранятся** (см. «Подход»).
- **`version: 2`.** Формат сохранения меняется; сохранения шага 002 (только у разработчика) сбрасываются в чистую подготовку — это и есть заявленное поведение `parseGameState`.
- **Буквы в состоянии хранятся нормализованными** (Ё → Е), а показываются из ответа как есть: «Е» открывает и Е, и Ё (FR-7) одной проверкой.
- **Стадия `finished`** вводится уже сейчас как заглушка, чтобы шаг 008 только добавил экран итогов.
- **`WordCells` — один компонент для пульта и табло** с пропом `isAnswerVisible`: на табло (по умолчанию `false`) закрытая клетка рендерится пустой, буквы в разметке нет (AC-10, тест компонента).
- **На пульте поле закрыто плашкой одинакового размера.** В `RoundView` видимость клеток переключается через `:hover` на поле, а длинные ответы помещаются в прокручиваемую область (AC-13).
- **Клавиатура на паузе, пока открыто подтверждение**, и не перехватывает ввод в полях — иначе буквы попадали бы в игру при наборе.
- **`applySetupAction` выносится в свой файл:** `applyAction` становится разбором по стадиям, иначе файл раздувается.
- **`GameView.vue` удаляется** — его место занимают `RoundView` и `FinishedView`.

## Влияние на архитектуру

Нет. Новая подпапка `game/round/` — детализация слоя. Случайность приходит в действии — как и описано в принципе 3.

## Тест-план

| Критерий | Как проверяем |
|---|---|
| AC-1 | `startRound.test.ts`: 5 раундов с разными числами — все вопросы по разу |
| AC-2 | `startRound.test.ts`: 3 команды, 3 раунда — каждая начинает по разу; на 4-м круг заново |
| AC-3 | `applyRoundAction.test.ts`, `getNextTeamId.test.ts` |
| AC-4 | `applyRoundAction.test.ts`, `getWordCells.test.ts` |
| AC-5 | `applyRoundAction.test.ts` (повтор не меняет состояние), `useLetterKeys.test.ts` + вручную |
| AC-6 | `applyRoundAction.test.ts` (выбывание, пропуск выбывших, все выбыли) |
| AC-7 | `applyRoundAction.test.ts` |
| AC-8 | вручную |
| AC-9 | `applyAction.test.ts` (`nextRound`, `finishGame`, стадия `finished`) + вручную |
| AC-10 | `WordCells.test.ts` (happy-dom): закрытые клетки без текста при `isAnswerVisible = false` + вручную |
| AC-11 | `parseGameState.test.ts` (раунд читается обратно) + вручную |
| AC-12 | `getWordLayout.test.ts` (20 букв одним словом → ≥ 90 px; 4 × 5 букв; переносы по словам) + вручную |
| AC-13 | Проверка в Chromium: одинаковый размер плашки для разных ответов, наведение и уход курсора, выбор клетки на «Плюсе», отдельное табло |

## Риски

- **Ширина названий 6 команд в одну строку.** Карточка ~300 px: 20 символов при 54 px — две строки. Если на проверке не влезет — две строки по 3 карточки, зона слова станет ниже (на тестовых ответах всё равно ≥ 90 px).
- **Клавиатура в английской раскладке** — буквы не распознаются (вне скоупа). Для ввода букв ведущий переключается на русскую раскладку.
