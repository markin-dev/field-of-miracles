type GameConfig = {
  wrongLetterMessages: readonly [string, ...string[]];
  minTeams: number;
  maxTeams: number;
  maxTeamNameLength: number;
  maxAnswerLetters: number;
  defaultRoundCount: number;
  wordBonus: number;
  doubleMinimum: number;
  plusLetterValue: number;
  historyLimit: number;
  prizeLetterValue: number;
  snowballAmount: number;
  snowballLetterValue: number;
};

export const GAME_CONFIG: GameConfig = {
  wrongLetterMessages: [
    'НЕТ ТАКОЙ БУКВЫ, ДОЛБОЁБЫ',
    'И вы все за эту букву проголосовали?',
    'Пиздец, целой командой мимо...',
    'А ведь в детстве вы подавали надежды...',
    'Вы хоть иногда попадаете или это принципиальная позиция?',
    'Ну хоть оделись вы красиво',
    'Похлопаем команде за смелость сказать эту хуйню вслух!',
    'От вашего ответа даже барабан охуел',
    'В принципе, от вас большего и не ждали',
    'Вы, блять, репетировали или так само вышло?',
    'Пездец. А ведь кто-то вас на работу взял',
    'Блять, вы хоть вопрос слышали, животные?',
  ],

  minTeams: 2,
  // Больше 6 команд не помещаются на табло крупно (спека 002, Q1)
  maxTeams: 6,
  maxTeamNameLength: 20,
  maxAnswerLetters: 20,
  defaultRoundCount: 5,
  // Команде, открывшей слово (docs/product.md, Q5)
  wordBonus: 1000,
  // ×2 при нуле очков раунда (docs/product.md, Q4)
  doubleMinimum: 300,
  // Номинал открытой клетки на «Плюсе» (спека 005, FR-11)
  plusLetterValue: 300,
  // Сколько шагов назад можно отменить (спека 005, Q4)
  historyLimit: 50,
  // Отказ от приза — буква по самому дорогому номиналу (docs/product.md, Q3)
  prizeLetterValue: 1000,
  // Снежок забирает до стольких очков раунда (docs/product.md, Q12)
  snowballAmount: 300,
  // Номинал буквы на снежке без цели (спека 006, FR-9)
  snowballLetterValue: 350,
};
