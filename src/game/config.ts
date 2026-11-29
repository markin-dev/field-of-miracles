type GameConfig = {
  minTeams: number;
  maxTeams: number;
  maxTeamNameLength: number;
  maxAnswerLetters: number;
  defaultRoundCount: number;
  wordBonus: number;
  doubleMinimum: number;
  historyLimit: number;
};

export const GAME_CONFIG: GameConfig = {
  minTeams: 2,
  // Больше 6 команд не помещаются на табло крупно (спека 002, Q1)
  maxTeams: 6,
  maxTeamNameLength: 20,
  maxAnswerLetters: 20,
  defaultRoundCount: 5,
  // Команде, открывшей слово (docs/product.md, Q5)
  wordBonus: 1000,
  // ×2 при нуле очков раунда (docs/product.md, Q4)
  doubleMinimum: 100,
  // Сколько шагов назад можно отменить (спека 005, Q4)
  historyLimit: 50,
};
