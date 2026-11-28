# 001: Задачи

План: [plan.md](./plan.md)

Каждая задача маленькая и после неё проект собирается, тесты зелёные.

- [ ] **T1.** `.gitignore`, коммит «спека и план 001» (вместе с `docs/`, `AGENTS.md`, `CLAUDE.md`, `specs/`).
- [ ] **T2.** `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, установка зависимостей. → AC-8
- [ ] **T3.** Точка входа: `main.ts`, `App.vue`, `styles.css`, `env.d.ts`; `ui/shared/getScreen.ts` с тестом; заглушки `PultScreen.vue` и `BoardScreen.vue`. → AC-1, AC-3
- [ ] **T4.** `src/architecture.test.ts`: перенос из village-sim, новая таблица слоёв, проверка `window`/`document`/`localStorage` в `game`, юнит-тесты на каждое правило; `src/game/.gitkeep`. → AC-9…AC-12
- [ ] **T5.** Пульт: `platform/screen/openBoardWindow.ts` с тестом, кнопка «Открыть табло» в `PultScreen.vue`. → AC-1, AC-2
- [ ] **T6.** Сцена: `ui/board/stage.ts`, `getStageFit.ts` с тестом, `useWindowSize.ts`, `BoardStage.vue`. → AC-4
- [ ] **T7.** Табло: `branding.ts`, `BoardTitle.vue`, фон и подсказка в `BoardScreen.vue`. → FR-4, NFR-1
- [ ] **T8.** Полноэкранный режим: `enterFullscreen.ts`, `subscribeFullscreen.ts`, `useFullscreen.ts`, клик по табло, подсказка только вне полного экрана. → AC-5
- [ ] **T9.** `useIdleCursor.ts` с тестом, скрытие курсора на табло. → AC-6
- [ ] **T10.** Раздел «Команды» в `AGENTS.md`. → AC-13
- [ ] **T11.** Проверка: тесты, типы, сборка; ручная проверка нарушений архитектуры на реальном `src/`; табло в браузере при 1280 × 720, 1920 × 1080, 3840 × 2160. → AC-1…AC-12
- [ ] **T12.** Статус спеки `Done`, roadmap ✅, коммит «реализация 001».
