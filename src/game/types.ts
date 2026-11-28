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

export type GameStage = 'setup' | 'playing' | 'finished';

export type RoundOutcome = { kind: 'won'; teamId: string } | { kind: 'noWinner' };

export type RoundState = {
  // Индекс в questionSet.questions
  questionIndex: number;
  currentTeamId: string;
  eliminatedTeamIds: string[];
  // Нормализованы: Ё хранится как Е. Открытые клетки не хранятся — выводятся из названных букв
  namedLetters: string[];
  // null — раунд идёт; иначе слово открыто целиком
  outcome: RoundOutcome | null;
};

// Пара чисел 0…1 от пульта: правила игры сами случайность не создают (docs/architecture.md, принцип 3)
export type RoundRandom = {
  questionRoll: number;
  teamRoll: number;
};

export type GameState = {
  // При смене формата старое сохранение не подходит и заменяется начальным состоянием
  version: 2;
  stage: GameStage;
  teams: Team[];
  // id команды — 'team-<n>': без случайности и не повторяется после удалений
  nextTeamNumber: number;
  questionSet: QuestionSet;
  roundCount: number;
  // 0 во время подготовки
  currentRound: number;
  round: RoundState | null;
  // Вопросы не повторяются в пределах игры
  playedQuestionIndexes: number[];
  // Кто уже начинал раунд в текущем круге: начинающие не повторяются, пока не начнут все
  startedTeamIds: string[];
};

export type GameAction =
  | { type: 'addTeam' }
  | { type: 'renameTeam'; teamId: string; name: string }
  | { type: 'removeTeam'; teamId: string }
  | { type: 'setQuestions'; questionSet: QuestionSet }
  | { type: 'setRoundCount'; roundCount: number }
  | { type: 'startGame'; random: RoundRandom }
  | { type: 'nameLetter'; letter: string }
  | { type: 'passTurn' }
  | { type: 'guessWord'; isCorrect: boolean }
  | { type: 'revealWord' }
  | { type: 'nextRound'; random: RoundRandom }
  | { type: 'finishGame' }
  | { type: 'newGame' };
