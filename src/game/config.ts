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
    'НЕТ ТАКОЙ БУКВЫ, ДОЛБОЁБ',
    'Дурачок, неужели ты думал, что есть такая буква?',
    'Пиздец, позор семьи...',
    'А ведь в детстве ты подавал надежды...',
    'Твоя команда сейчас пересматривает состав',
    'Ты хоть иногда попадаешь или это принципиальная позиция?',
    'Ну хоть одет красиво',
    'Очевидно, образование было бесплатным',
    'Похлопаем за смелость сказать эту хуйню вслух!',
    'Даже барабан немного охуел',
    'В принципе, от тебя большего и не ждали',
    'Ты, блять, специально или от природы такой?',
    'Пиздец. А ведь тебя кто-то на работу взял',
    'Блять, ты хоть вопрос слышал, животное?',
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
