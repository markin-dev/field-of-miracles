# 002: План реализации

- **Статус:** Approved <!-- Draft | Approved -->
- **Спека:** [spec.md](./spec.md)

## Подход

Здесь впервые появляется то, что описано в `docs/architecture.md` («Состояние и окна»):

```
Пульт: кнопка ─► GameAction ─► applyAction(state, action) ─► state ─► localStorage
Табло:                                  перерисовка ◄── событие storage ◄──┘
```

- `game` — состояние подготовки, действия над ним, проверки (название команды, можно ли начать) и разбор файла вопросов. Всё чистые функции с подробными тестами.
- `platform` — чтение и запись состояния в `localStorage`, подписка на изменения из другого окна, чтение файла (UTF-8 / Windows-1251) и скачивание примера.
- `ui` — композабл `useGame` (одно место, где состояние читается, меняется и сохраняется), композабл `useConfirm` для окна подтверждения, экраны подготовки и игры на пульте, заставка на табло.

Табло использует тот же `useGame`, но не вызывает `dispatch` (FR-3).

## Затрагиваемые слои и файлы

| Слой | Файл | Что появляется / меняется |
|---|---|---|
| `game` | `src/game/types.ts` | `GameState`, `GameAction`, `Team`, `Question`, `QuestionSet` |
| `game` | `src/game/config.ts` | `GAME_CONFIG`: 2–6 команд, 20 символов в названии, 20 букв в ответе, 5 раундов по умолчанию |
| `game` | `src/game/createInitialState.ts` | подготовка без команд, тестовые вопросы, число раундов по умолчанию |
| `game` | `src/game/applyAction.ts` | действия подготовки и начала / сброса игры |
| `game` | `src/game/getTeamNameError.ts` | текст ошибки названия или `null` |
| `game` | `src/game/getStartGameProblems.ts` | список причин, почему нельзя начать (пустой — можно) |
| `game` | `src/game/parseGameState.ts` | `unknown` из хранилища → `GameState` или `null` (NFR-3) |
| `game` | `src/game/questions/normalizeAnswer.ts` | верхний регистр, лишние пробелы; подсчёт букв |
| `game` | `src/game/questions/parseQuestionsFile.ts` | текст файла → вопросы или список ошибок по блокам |
| `game` | `src/game/questions/formatQuestionsFile.ts` | вопросы → текст файла (пример для скачивания) |
| `game` | `src/game/questions/testQuestions.ts` | 5 тестовых вопросов (FR-9) |
| `platform` | `src/platform/storage/readStoredValue.ts` | `localStorage` → `unknown` (битый JSON → `null`) |
| `platform` | `src/platform/storage/writeStoredValue.ts` | значение → `localStorage` |
| `platform` | `src/platform/storage/subscribeStoredValue.ts` | событие `storage` по ключу → колбэк; возвращает отписку |
| `platform` | `src/platform/files/decodeText.ts` | байты → текст: UTF-8, при ошибке — Windows-1251 |
| `platform` | `src/platform/files/readTextFile.ts` | `File` → текст через `decodeText` |
| `platform` | `src/platform/files/downloadTextFile.ts` | сохранить текст файлом |
| `ui` | `src/ui/composables/useGame.ts` | `state`, `dispatch`, `init`, `destroy` |
| `ui` | `src/ui/composables/useConfirm.ts` | `request`, `confirm`, `cancel`, `ask(...) → Promise<boolean>` |
| `ui` | `src/ui/pult/PultScreen.vue` | подключает `useGame` и `useConfirm`, выбирает экран по стадии |
| `ui` | `src/ui/pult/ConfirmDialog.vue` | окно подтверждения (FR-22) |
| `ui` | `src/ui/pult/setup/SetupView.vue` | экран подготовки: команды, вопросы, раунды, «Начать игру» |
| `ui` | `src/ui/pult/setup/TeamList.vue` | поля названий, удаление, «+» |
| `ui` | `src/ui/pult/setup/QuestionsPanel.vue` | набор вопросов, загрузка, ошибки, пример, показать / скрыть |
| `ui` | `src/ui/pult/game/GameView.vue` | «Раунд 1 из N», команды, «Новая игра» |
| `ui` | `src/ui/board/BoardScreen.vue` | подключает `useGame`; название сверху, под ним команды или «Раунд 1» |
| `ui` | `src/ui/board/BoardTeams.vue` | карточки команд (до 6, сетка 3 × 2) |
| `ui` | `src/ui/board/BoardTitle.vue` | без изменений по смыслу, только размер в раскладке с командами |

## Типы и контракты

```ts
// game/types.ts
type Team = { id: string; name: string };            // name — как введено; проверяется и обрезается при старте
type Question = { text: string; answer: string };    // answer уже нормализован: 'НОВЫЙ ГОД'
type QuestionSource = { kind: 'test' } | { kind: 'file'; fileName: string };
type QuestionSet = { source: QuestionSource; questions: Question[] };
type GameStage = 'setup' | 'playing';

type GameState = {
  version: 1;               // при смене формата старое сохранение не подходит → начальное состояние
  stage: GameStage;
  teams: Team[];
  nextTeamNumber: number;   // id команды — 'team-<n>': без случайности, уникально и после удалений
  questionSet: QuestionSet;
  roundCount: number;
  currentRound: number;     // 0 в подготовке, 1 после старта
};

type GameAction =
  | { type: 'addTeam' }
  | { type: 'renameTeam'; teamId: string; name: string }
  | { type: 'removeTeam'; teamId: string }
  | { type: 'setQuestions'; questionSet: QuestionSet }
  | { type: 'setRoundCount'; roundCount: number }
  | { type: 'startGame' }
  | { type: 'newGame' };

const applyAction = (state: GameState, action: GameAction): GameState => ...;
// - в стадии 'playing' меняет только 'newGame', остальное возвращает state без изменений (FR-20);
// - addTeam при 6 командах — без изменений; setRoundCount ограничивается 1…число вопросов;
// - setQuestions уменьшает roundCount до числа вопросов (FR-18);
// - startGame — только если getStartGameProblems пуст; обрезает пробелы в названиях;
// - newGame — стадия 'setup', currentRound 0; команды, вопросы, раунды сохраняются (Q6).

const getTeamNameError = ({ name, teamId, teams }: { name: string; teamId: string; teams: Team[] }): string | null => ...;
const getStartGameProblems = (state: GameState): string[] => ...;
const parseGameState = (value: unknown): GameState | null => ...; // type guards, без `as`

// game/questions/parseQuestionsFile.ts
type QuestionFileError = { blockNumber: number; preview: string; message: string };

type ParseQuestionsResult =
  | { isValid: true; questions: Question[] }
  | { isValid: false; errors: QuestionFileError[] };

const parseQuestionsFile = (text: string): ParseQuestionsResult => ...;
// строки по \r?\n; блоки — группы непустых строк, разделённые пустыми (из одних пробелов);
// последняя строка блока — ответ, остальные через пробел — вопрос;
// ошибки: пустой файл; блок из одной строки; недопустимый символ в ответе; больше 20 букв.
// preview — первые ~40 символов вопроса, чтобы ведущий нашёл блок в файле.

// platform/storage
const readStoredValue = (key: string): unknown => ...;           // null, если нет или битый JSON
const writeStoredValue = ({ key, value }: { key: string; value: unknown }): void => ...;
const subscribeStoredValue = ({ key, onChange }: { key: string; onChange: (value: unknown) => void }): (() => void) => ...;

// platform/files
const decodeText = (bytes: Uint8Array): string => ...;
const readTextFile = (file: File): Promise<string> => ...;
const downloadTextFile = ({ fileName, text }: { fileName: string; text: string }): void => ...;

// ui/composables/useGame.ts
const useGame = (): {
  state: Ref<GameState>;     // shallowRef: состояние всегда заменяется целиком
  dispatch: (action: GameAction) => void;   // applyAction → state → writeStoredValue
  init: () => void;          // читает сохранение (parseGameState ?? createInitialState) и подписывается
  destroy: () => void;
} => ...;

// ui/composables/useConfirm.ts
type ConfirmRequest = { message: string; confirmLabel: string };

const useConfirm = (): {
  request: Ref<ConfirmRequest | null>;      // что показывает ConfirmDialog
  ask: (request: ConfirmRequest) => Promise<boolean>;
  confirm: () => void;
  cancel: () => void;
} => ...;
```

## Ключевые решения

- **Одно состояние на всю игру, а не отдельные ключи для команд, вопросов и т. п.** Пишется целиком при каждом изменении (это килобайты, пишется мгновенно). Так табло всегда видит согласованную картинку, а отмена (шаг 005) — просто предыдущее состояние.
- **Сохранение проверяется при чтении** (`parseGameState`) и при любом несовпадении формата заменяется начальным — NFR-3. Поле `version` даёт явный способ сбросить старые сохранения при смене формата.
- **Названия хранятся как введены, проверяются при показе.** Если обрезать пробелы на каждое нажатие, нельзя набрать пробел между словами. Пробелы по краям убираются при старте игры.
- **Id команды — счётчик в состоянии**, а не случайное число: в `game` случайности нет, а номер после удалений не повторяется.
- **Ошибки разбора файла не сохраняются** — это локальное состояние экрана подготовки.
- **Кодировка:** сначала UTF-8 в строгом режиме (`TextDecoder` с `fatal: true`); если байты не UTF-8 — Windows-1251. Файл в Windows-1251 почти никогда не бывает корректным UTF-8, а русский текст в UTF-8 — всегда.
- **Пример файла собирается из тестовых вопросов** (`formatQuestionsFile`), а не лежит отдельным файлом: формат один, разойтись не могут. Тест: пример разбирается обратно в те же вопросы (AC-7).
- **Подтверждение — своё окно, а не `window.confirm`.** Системное окно нельзя оформить и подписать кнопки «Да, удалить», а на большом празднике ведущему нужна ясная кнопка.
- **Ключ хранилища** — `field-of-miracles:game`.

### Тестовые вопросы (FR-9)

| Случай | Вопрос (сокращённо) | Ответ |
|---|---|---|
| одно слово | Кого лепят зимой во дворе и надевают ему ведро на голову? | СНЕГОВИК |
| несколько слов | Главный зимний праздник | НОВЫЙ ГОД |
| дефис | Сказочная птица с огненными перьями | ЖАР-ПТИЦА |
| Ё | Что наряжают к празднику игрушками и гирляндами? | ЁЛКА |
| ровно 20 букв, вопрос в две строки | Тёмное время праздника и разноцветные огни над городом | НОВОГОДНЯЯ НОЧЬ И САЛЮТ |

Ровно 20 букв проверяется тестом, чтобы набор не разошёлся с FR-9.

## Влияние на архитектуру

Нет. Появляется подпапка `platform/files/` — детализация существующего слоя. Порядок «состояние → `localStorage` → событие `storage` → табло» уже описан в `docs/architecture.md`.

## Тест-план

| Критерий | Как проверяем |
|---|---|
| AC-1 | `useGame.test.ts` (событие `storage` обновляет состояние) + вручную: два окна |
| AC-2 | `useGame.test.ts` (init читает сохранённое) + вручную: перезагрузка обоих окон |
| AC-3 | `getTeamNameError.test.ts`, `getStartGameProblems.test.ts` + вручную |
| AC-4 | `useConfirm.test.ts` (отмена → `false`, действие не выполняется) + вручную |
| AC-5 | `parseQuestionsFile.test.ts`, `decodeText.test.ts` (UTF-8 и Windows-1251) + вручную |
| AC-6 | `parseQuestionsFile.test.ts` — тест на каждый вид ошибки и номер блока; `applyAction.test.ts` — набор не меняется без `setQuestions` |
| AC-7 | `formatQuestionsFile.test.ts`: пример → разбор → те же вопросы |
| AC-8 | вручную |
| AC-9 | `applyAction.test.ts` (`setRoundCount`, `setQuestions`) |
| AC-10 | `applyAction.test.ts` (действия в стадии `playing` игнорируются) + вручную |
| AC-11 | `parseGameState.test.ts` + вручную: испортить значение в инструментах разработчика |
| AC-12 | вручную: 6 команд по 20 символов, 1280 × 720 и 1920 × 1080 |

## Риски

- **Событие `storage` не приходит в окно, которое само записало.** Это и нужно: пульт обновляется сам, табло — по событию. Но если открыть два пульта, они будут перетирать друг друга — вне скоупа, в памятку ведущему (шаг 011): пульт один.
- **`TextDecoder('windows-1251')` в Node для тестов.** Node собран с полной ICU и эту кодировку знает; если нет — тест на Windows-1251 переносим в happy-dom.
- **Ширина 6 названий по 20 символов.** Сетка 3 × 2 карточки по ~600 px при шрифте 54 px вмещает 20 символов; длинное слово без пробелов переносится по символам, а не вылезает за карточку.
