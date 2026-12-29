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

export type QuestionSource = { kind: 'combined' } | { kind: 'test' } | { kind: 'file'; fileName: string };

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
  // Кто крутил — для подсказки ведущему («Банкрот у «…»»)
  teamId: string;
};

// spin — ждём вращения; letter — букву или слово (сектор очков, ×2, Приз после отказа); cell — номер клетки или слово (Плюс);
// prize — выбор на Призе; snowball — выбор соперника для Снежка (спека 006)
export type TurnPhase = 'spin' | 'letter' | 'cell' | 'prize' | 'snowball';

export type TeamScore = {
  // За прошлые раунды
  total: number;
  // В текущем раунде: сгорает на Банкроте, в конце раунда переходит в total
  round: number;
};

export type Snowball = {
  fromTeamId: string;
  targetTeamId: string;
  // Сколько очков раунда забрано: до 300, но не больше, чем было у соперника
  amount: number;
};

export type RoundOutcome = { kind: 'won'; teamId: string } | { kind: 'noWinner' };

export type RoundState = {
  // Индекс в questionSet.questions
  questionIndex: number;
  currentTeamId: string;
  eliminatedTeamIds: string[];
  // Нормализованы: Ё хранится как Е. Открытые клетки не хранятся — выводятся из названных букв
  namedLetters: string[];
  wrongLetterMessageIndex?: number;
  // null — раунд идёт; иначе слово открыто целиком
  outcome: RoundOutcome | null;
  lastSpin: Spin | null;
  phase: TurnPhase;
  // Забрали приз в этом раунде — они же в eliminatedTeamIds (спека 006, FR-3)
  prizeTeamIds: string[];
  // Последний снежок — для подсказки ведущему; сбрасывается при вращении
  lastSnowball: Snowball | null;
};

// Пара чисел 0…1 от пульта: правила игры сами случайность не создают (docs/architecture.md, принцип 3)
export type RoundRandom = {
  questionRoll: number;
  teamRoll: number;
};

export type GameState = {
  // При смене формата старое сохранение не подходит и заменяется начальным состоянием
  version: 6;
  stage: GameStage;
  teams: Team[];
  // id команды — 'team-<n>': без случайности и не повторяется после удалений
  nextTeamNumber: number;
  questionSet: QuestionSet;
  roundCount: number;
  // 0 во время подготовки
  currentRound: number;
  // После продления исключаем повторы по тексту, в том числе в исходном наборе
  isExtended?: boolean;
  round: RoundState | null;
  // Вопросы не повторяются в пределах игры
  playedQuestionIndexes: number[];
  // Кто уже начинал раунд в текущем круге: начинающие не повторяются, пока не начнут все
  startedTeamIds: string[];
  spinCount: number;
  // По id команды
  scores: Record<string, TeamScore>;
  // Итоги: сколько мест открыто на табло, снизу вверх; группы поделивших место — по одной (спека 008, FR-4)
  revealedPlaceCount: number;
};

export type GameAction =
  | { type: 'addTeam' }
  | { type: 'renameTeam'; teamId: string; name: string }
  | { type: 'removeTeam'; teamId: string }
  | { type: 'setQuestions'; questionSet: QuestionSet }
  | { type: 'setRoundCount'; roundCount: number }
  | { type: 'startGame'; random: RoundRandom }
  | { type: 'nameLetter'; letter: string; wrongLetterMessageIndex?: number }
  | { type: 'passTurn' }
  | { type: 'guessWord'; isCorrect: boolean }
  | { type: 'revealWord' }
  | { type: 'spinWheel'; random: SpinRandom }
  | { type: 'openCell'; cellNumber: number }
  | { type: 'takePrize' }
  | { type: 'declinePrize' }
  | { type: 'throwSnowball'; targetTeamId: string }
  // Админская панель — только при метке ?debug на пульте (спека 007)
  | { type: 'debugQuickStart'; teamNames: string[]; random: RoundRandom }
  | { type: 'debugSetQuestion'; questionIndex: number }
  | { type: 'debugMakeLastRound' }
  | { type: 'debugSetScore'; teamId: string; score: TeamScore }
  | { type: 'debugSetTurn'; teamId: string }
  | { type: 'debugOpenAllButOne'; roll: number }
  | { type: 'debugFinishGame' }
  | { type: 'nextRound'; random: RoundRandom }
  | { type: 'finishGame' }
  | { type: 'revealNextPlace' }
  | { type: 'appendQuestions'; questions: Question[] }
  | { type: 'extendGame'; additionalRounds: number; random: RoundRandom }
  | { type: 'newGame' };
