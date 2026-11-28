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

export type Sector =
  | { kind: 'points'; value: number }
  | { kind: 'bankrupt' }
  | { kind: 'zero' }
  | { kind: 'double' }
  | { kind: 'plus' }
  | { kind: 'prize' }
  | { kind: 'greeting' }
  | { kind: 'snowball' };

// Три числа 0…1 от пульта: сектор, точка остановки стрелки внутри сектора, число оборотов
export type SpinRandom = {
  sectorRoll: number;
  offsetRoll: number;
  turnsRoll: number;
};

export type Spin = {
  // Сквозной номер вращения в игре: новый id — табло запускает анимацию
  id: number;
  // Индекс в WHEEL_SECTORS
  sectorIndex: number;
  // Хранятся, чтобы барабан на обоих экранах остановился в одной и той же точке
  offsetRoll: number;
  turnsRoll: number;
};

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
  lastSpin: Spin | null;
};

// Пара чисел 0…1 от пульта: правила игры сами случайность не создают (docs/architecture.md, принцип 3)
export type RoundRandom = {
  questionRoll: number;
  teamRoll: number;
};

export type GameState = {
  // При смене формата старое сохранение не подходит и заменяется начальным состоянием
  version: 3;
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
  spinCount: number;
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
  | { type: 'spinWheel'; random: SpinRandom }
  | { type: 'nextRound'; random: RoundRandom }
  | { type: 'finishGame' }
  | { type: 'newGame' };
