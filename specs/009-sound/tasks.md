# 009: Задачи

План: [plan.md](./plan.md)

Каждая задача маленькая и после неё проект собирается, тесты зелёные.

- [ ] **T1.** Коммит «спека и план 009»; строка про ключ звука в `docs/architecture.md`.
- [ ] **T2.** `SPIN_EASING` в `wheelTiming.ts`, `BoardWheel` берёт кривую оттуда; `getBezierTime`, `getCrackleTimes` — с тестами. → AC-1
- [ ] **T3.** `getSectorSound`, `getRoundSounds`, `getFinishSound` — с тестами. → AC-2…AC-7
- [ ] **T4.** `platform/audio`: типы, `createSoundPlayer` (контекст, громкость с компрессором, `play`, щелчки, `stopAll`, разблокировка, заглушка без Web Audio — с тестом), `soundRecipes`.
- [ ] **T5.** `useSoundSettings`, `useBoardSound` — с тестами; `onSpinStart` / `onSpinCancel` в `useWheelSpin` — с тестами. → AC-6, AC-8, AC-10
- [ ] **T6.** Табло: `BoardScreen` (плеер, «Включить звук», разблокировка), `BoardRound` (треск, сектор, звуки раунда), `BoardFinish` (места). → AC-1…AC-6, AC-9
- [ ] **T7.** Пульт: «🔊 Звук / 🔇 Без звука» и «Проверить звук» в шапке. → AC-8, AC-10
- [ ] **T8.** Проверка: тесты, типы, сборка; ручной проход всех звуков в игре и на итогах, отмена, перезагрузка, «Без звука», проверка звука, без сети; подбор громкости рецептов на слух. → AC-1…AC-11
- [ ] **T9.** Статус спеки `Done`, roadmap ✅, коммит «реализация 009».
