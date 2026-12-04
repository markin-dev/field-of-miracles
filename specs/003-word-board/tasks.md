# 003: Задачи

План: [plan.md](./plan.md)

Каждая задача маленькая и после неё проект собирается, тесты зелёные.

- [x] **T1.** Коммит «спека и план 003».
- [x] **T2.** Типы раунда, `version: 2`, `createInitialState`, `parseGameState` с тестами на раунд. → AC-11
- [x] **T3.** `alphabet`, `normalizeLetter`, `pickIndex`, `getNextTeamId`, `isWordOpened` с тестами. → AC-3, AC-4
- [x] **T4.** `startRound` с тестами (вопросы и начинающие без повторов). → AC-1, AC-2
- [x] **T5.** `applyRoundAction` с тестами по таблице правил хода. → AC-3…AC-7
- [x] **T6.** `applySetupAction` (вынос), `applyAction` по стадиям: `startGame` с раундом, `nextRound`, `finishGame`, `newGame` — с тестами. → AC-9
- [x] **T7.** `getWordCells` с тестами (пробелы, дефис, Ё, номера). → AC-4
- [x] **T8.** `getWordLayout` с тестами. → AC-12
- [x] **T9.** `WordCells.vue` с тестом компонента (закрытые клетки пустые на табло). → AC-10
- [x] **T10.** `useLetterKeys` с тестами, `createRoundRandom`. → AC-5
- [x] **T11.** Пульт: `RoundView`, `PultAlphabet`, `NewGameButton`, `FinishedView`, выбор по стадии в `PultScreen`; удалить `GameView`. → AC-5, AC-8, AC-9
- [x] **T12.** Табло: `BoardTitle` компактный, `BoardRound`, `BoardTeamStrip`, `BoardAlphabet`, стадии в `BoardScreen`. → AC-10, AC-12
- [x] **T13.** Проверка: тесты, типы, сборка; ручная проверка полного прохода 5 раундов в двух окнах, перезагрузки посреди раунда, ответа из 20 букв при 1280 × 720 и 1920 × 1080. → AC-1…AC-12
- [x] **T14.** Статус спеки `Done`, roadmap ✅, коммит «реализация 003».
- [x] **T15.** Ревизия 2: убрать текстовую строку с ответом, скрыть поле целиком до наведения и проверить выбор клетки на «Плюсе». → AC-13
