# 002: Задачи

План: [plan.md](./plan.md)

Каждая задача маленькая и после неё проект собирается, тесты зелёные.

- [x] **T1.** Коммит «спека и план 002».
- [ ] **T2.** `game/types.ts`, `game/config.ts`. → FR-7, FR-11
- [ ] **T3.** Вопросы: `normalizeAnswer`, `parseQuestionsFile`, `formatQuestionsFile`, `testQuestions` с тестами (каждый вид ошибки, 20 букв, пример → разбор). → AC-5…AC-7, FR-9
- [ ] **T4.** Состояние: `createInitialState`, `getTeamNameError`, `getStartGameProblems`, `applyAction` с тестами по каждому действию и стадии. → AC-3, AC-6, AC-9, AC-10
- [ ] **T5.** `parseGameState` с тестами на корректное, чужое и испорченное значение. → AC-11
- [ ] **T6.** `platform/storage`: `readStoredValue`, `writeStoredValue`, `subscribeStoredValue` с тестами в happy-dom. → AC-1, AC-2
- [ ] **T7.** `platform/files`: `decodeText` с тестами (UTF-8, Windows-1251), `readTextFile`, `downloadTextFile`. → AC-5, AC-7
- [ ] **T8.** `useGame` с тестами (чтение сохранения, запись при `dispatch`, обновление по событию). → AC-1, AC-2
- [ ] **T9.** `useConfirm` с тестами, `ConfirmDialog.vue`. → AC-4
- [ ] **T10.** Пульт: `SetupView`, `TeamList`, `QuestionsPanel`, `GameView`, выбор экрана по стадии в `PultScreen`. → AC-3…AC-10
- [ ] **T11.** Табло: `useGame` в `BoardScreen`, `BoardTeams`, «Раунд 1» после старта. → AC-1, AC-10, AC-12
- [ ] **T12.** Проверка: тесты, типы, сборка; ручная проверка в двух окнах (команды, перезагрузка, файл UTF-8 и Windows-1251, файл с ошибками, испорченное сохранение, 6 команд по 20 символов). → AC-1…AC-12
- [ ] **T13.** Статус спеки `Done`, roadmap ✅, коммит «реализация 002».
