export type Team = {
  id: string;
  // Как введено ведущим: пробелы по краям убираются при старте игры
  name: string;
};

export type Question = {
  // Переносы строк сохраняются — как в файле ведущего
  text: string;
  // Нормализован: верхний регистр, одиночные пробелы — 'НОВЫЙ ГОД'
  answer: string;
};

export type QuestionSource = { kind: 'test' } | { kind: 'file'; fileName: string };

export type QuestionSet = {
  source: QuestionSource;
  questions: Question[];
};

export type GameStage = 'setup' | 'playing';

export type GameState = {
  // При смене формата старое сохранение не подходит и заменяется начальным состоянием
  version: 1;
  stage: GameStage;
  teams: Team[];
  // id команды — 'team-<n>': без случайности и не повторяется после удалений
  nextTeamNumber: number;
  questionSet: QuestionSet;
  roundCount: number;
  // 0 во время подготовки
  currentRound: number;
};

export type GameAction =
  | { type: 'addTeam' }
  | { type: 'renameTeam'; teamId: string; name: string }
  | { type: 'removeTeam'; teamId: string }
  | { type: 'setQuestions'; questionSet: QuestionSet }
  | { type: 'setRoundCount'; roundCount: number }
  | { type: 'startGame' }
  | { type: 'newGame' };
