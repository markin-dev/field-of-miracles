type GameConfig = {
  minTeams: number;
  maxTeams: number;
  maxTeamNameLength: number;
  maxAnswerLetters: number;
  defaultRoundCount: number;
};

export const GAME_CONFIG: GameConfig = {
  minTeams: 2,
  // Больше 6 команд не помещаются на табло крупно (спека 002, Q1)
  maxTeams: 6,
  maxTeamNameLength: 20,
  maxAnswerLetters: 20,
  defaultRoundCount: 5,
};
