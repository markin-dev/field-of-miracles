# 001: План реализации

- **Статус:** Approved <!-- Draft | Approved -->
- **Спека:** [spec.md](./spec.md)

## Подход

Собираем проект вручную (без интерактивного `create-vite`), по образцу village-sim: один `tsconfig.json`, Vitest настраивается в `vite.config.ts`, архитектурный тест переносим из village-sim с новой таблицей слоёв.
Одно приложение, два экрана: `App.vue` один раз при запуске смотрит на адрес и показывает пульт (`/`) или табло (`/#/board`). Роутер не подключаем — экранов два, и они не переключаются внутри окна.
Табло — сцена 1920 × 1080: вычисление масштаба и отступов — чистая функция с тестами, компонент только применяет результат через `transform: scale`.
Работа с браузерными API (открыть окно, полноэкранный режим) — маленькие функции в `platform`, композаблы `ui` подписываются на них и отдают состояние компонентам.

## Зависимости

Версии — как в village-sim (проверены вместе).

| Пакет | Версия | Зачем |
|---|---|---|
| `vue` | ^3.5.46 | UI |
| `vite` | ^8.4.0 | dev-сервер, сборка |
| `@vitejs/plugin-vue` | ^6.0.11 | `.vue` файлы |
| `typescript` | ~6.0.3 | типы (TS 7 не поддерживается `vue-tsc`) |
| `vue-tsc` | ^3.3.14 | проверка типов с `.vue` |
| `vitest` | ^5.1.2 | тесты |
| `happy-dom` | ^21.0.4 | тесты композаблов и функций с DOM |
| `@vue/test-utils` | ^2.6.0 | понадобится для компонентов, ставим сразу вместе с happy-dom |
| `@types/node` | ^24.19.4 | `node:fs` в архитектурном тесте, конфиг Vite |

## Затрагиваемые слои и файлы

| Слой | Файл | Что появляется |
|---|---|---|
| — | `package.json` | скрипты, зависимости, `"type": "module"` |
| — | `tsconfig.json` | strict, алиас `@/*` → `src/*`, `moduleResolution: bundler` (как в village-sim) |
| — | `vite.config.ts` | плагин Vue, алиас `@`, секция `test` (окружение `node`, `src/**/*.test.ts`) |
| — | `index.html` | `lang="ru"`, заголовок «Чудесное поле», точка монтирования |
| — | `.gitignore` | `node_modules`, `dist`, `coverage`, `*.local` |
| вход | `src/main.ts` | создание Vue-приложения |
| вход | `src/App.vue` | `getScreen(location.hash)` → `PultScreen` или `BoardScreen` |
| вход | `src/styles.css` | сброс отступов, `100%` высоты, системный шрифт |
| вход | `src/env.d.ts` | типы для `.vue` модулей |
| `game` | `src/game/.gitkeep` | пустой слой (FR-10) |
| `platform` | `src/platform/screen/openBoardWindow.ts` | открыть табло отдельным окном или перевести фокус на открытое |
| `platform` | `src/platform/screen/enterFullscreen.ts` | развернуть элемент на весь экран |
| `platform` | `src/platform/screen/subscribeFullscreen.ts` | подписка на вход/выход из полноэкранного режима |
| `ui` | `src/ui/shared/getScreen.ts` | адрес → `'pult' \| 'board'` |
| `ui` | `src/ui/shared/branding.ts` | `GAME_TITLE = 'Чудесное поле'`, `GAME_EDITION = 'Бодрянка Edition'` |
| `ui` | `src/ui/pult/PultScreen.vue` | заголовок «Пульт ведущего», кнопка «Открыть табло» |
| `ui` | `src/ui/board/stage.ts` | `STAGE_WIDTH = 1920`, `STAGE_HEIGHT = 1080` |
| `ui` | `src/ui/board/getStageFit.ts` | размер окна → масштаб и отступы сцены |
| `ui` | `src/ui/board/BoardStage.vue` | сцена 1920 × 1080, вписанная в окно; содержимое — через слот |
| `ui` | `src/ui/board/BoardScreen.vue` | фон, название, табличка, подсказка; клик → полноэкранный режим; скрытие курсора |
| `ui` | `src/ui/board/BoardTitle.vue` | название и «прибитая» наискосок табличка |
| `ui` | `src/ui/composables/useWindowSize.ts` | размер окна (`resize`) |
| `ui` | `src/ui/composables/useFullscreen.ts` | `isFullscreen`, `enter` |
| `ui` | `src/ui/composables/useIdleCursor.ts` | `isCursorHidden` через 2 с без движения мыши |
| — | `src/architecture.test.ts` | проверка архитектуры |
| — | `AGENTS.md` | раздел «Команды» (AC-13) |

## Типы и контракты

```ts
// ui/shared/getScreen.ts
type Screen = 'pult' | 'board';
const getScreen = (hash: string): Screen => ...; // '#/board' → 'board', всё остальное → 'pult'

// ui/board/getStageFit.ts
type StageFit = { scale: number; offsetX: number; offsetY: number };

const getStageFit = (params: {
  viewportWidth: number;
  viewportHeight: number;
  stageWidth: number;
  stageHeight: number;
}): StageFit => ...;
// scale = min(vw / sw, vh / sh); отступы центрируют сцену и округляются до целых пикселей

// platform/screen/openBoardWindow.ts
const openBoardWindow = (): void => ...;
// window.open('', 'board', 'popup,width=1280,height=720') — по имени браузер вернёт уже открытое окно,
// не перезагружая его; если окно новое (about:blank) — переводим его на '/#/board'. Затем focus().

// platform/screen/enterFullscreen.ts
const enterFullscreen = (element: HTMLElement): Promise<void> => ...;

// platform/screen/subscribeFullscreen.ts
const subscribeFullscreen = (onChange: (isFullscreen: boolean) => void): (() => void) => ...; // возвращает отписку

// ui/composables — по правилу «без lifecycle-хуков внутри»
const useWindowSize = (): { width: Ref<number>; height: Ref<number>; init: () => void; destroy: () => void } => ...;
const useFullscreen = (): { isFullscreen: Ref<boolean>; enter: (element: HTMLElement) => void; init: () => void; destroy: () => void } => ...;
const useIdleCursor = ({ delayMs }: { delayMs: number }): { isCursorHidden: Ref<boolean>; init: () => void; destroy: () => void } => ...;
```

Архитектурный тест — тот же, что в village-sim (`findArchitectureViolations(files) → Violation[]`, правила данными в `LAYER_RULES`), с изменениями:

- слои `game`, `platform`, `ui`, `entry`; `game` → ничего, `platform` → `game`, `ui` и `entry` → всё; пакет `vue` — только в `ui` и `entry`;
- проверка «чистоты» применяется к `game`: кроме `Math.random`, `Date.now`, `performance.now`, `new Date` — ещё `window`, `document`, `localStorage` (как слова целиком);
- текст ошибки: «случайность и время передавай в действии, браузерные API — через `platform`».

## Ключевые решения

- **Масштаб сцены — `transform: scale`, а не пересчёт всех размеров.** Вся раскладка пишется в пикселях сцены 1920 × 1080, как в макете. Chrome и Edge перерисовывают текст после статичного `transform` в итоговом размере, поэтому он остаётся чётким. `will-change: transform` не ставим — с ним текст растрируется один раз и мылится. Запасной вариант, если на проверке NFR-2 текст размоется, — CSS-свойство `zoom` вместо `transform`.
- **Отступы сцены округляются до целых пикселей** — иначе вся сцена сдвинута на полпикселя и края букв размыты.
- **Повторное «Открыть табло» не перезагружает окно.** `window.open` с адресом перезагрузил бы уже открытое табло, а с пустым адресом и тем же именем — просто возвращает его.
- **Полноэкранный режим — по клику в любом месте табло.** Двойной клик отдельно не обрабатываем: первый же клик уже разворачивает. `Esc` браузер обрабатывает сам.
- **Шрифт — системный.** Праздничный шрифт выберем на шаге 010; он должен быть в проекте файлом, потому что интернета на празднике нет.
- **Окружение тестов — `node`**, тесты композаблов и `openBoardWindow` — с `// @vitest-environment happy-dom` в начале файла.
- **Git.** Репозиторий уже есть. Коммиты: «спека и план 001» → «реализация 001», без упоминаний ИИ (правило из `AGENTS.md`).

## Влияние на архитектуру

Нет. В `docs/architecture.md` в «Структуре каталогов» уже есть `platform/`, `ui/pult`, `ui/board`, `ui/shared`; появляется подпапка `platform/screen/` — это детализация, не изменение.

## Тест-план

| Критерий | Как проверяем |
|---|---|
| AC-1 | вручную: `npm install`, `npm run dev`, открыть страницу |
| AC-2 | `openBoardWindow.test.ts` (повторный вызов не меняет адрес открытого окна) + вручную в браузере |
| AC-3 | `getScreen.test.ts` + вручную: открыть `/#/board` |
| AC-4 | `getStageFit.test.ts` (широкое, узкое, квадратное окно, 4K) + вручную: менять размер окна |
| AC-5 | вручную: клик → полный экран, `Esc` → обратно, подсказка пропадает и появляется |
| AC-6 | `useIdleCursor.test.ts` (фейковые таймеры) + вручную |
| AC-7 | вручную: инструменты разработчика, размеры 1280 × 720, 1920 × 1080, 3840 × 2160; размеры шрифтов в пикселях сцены сверить с NFR-1 (название ≥ 135, табличка и подсказка ≥ 54) |
| AC-8 | `npm test`, `npm run typecheck`, `npm run build` |
| AC-9…AC-12 | юнит-тесты `findArchitectureViolations` на фейковых файлах + ручная проверка на реальном `src/` |
| AC-13 | просмотр `AGENTS.md` |

## Риски

- **`focus()` чужого окна.** Браузер может не перевести фокус на уже открытое табло. Тогда окно всё равно не дублируется (AC-2 выполняется), а на шаге 011 добавим в памятку «табло уже открыто — переключитесь на него».
- **Блокировщик всплывающих окон.** Окно открывается по клику, поэтому обычно не блокируется. Если заблокирует — разрешить всплывающие окна для сайта; добавим в памятку ведущему (шаг 011).
- **Размытый текст при масштабе** — см. запасной вариант с `zoom` в «Ключевых решениях».
