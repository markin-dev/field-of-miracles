type FlipParams = {
  // Задержки, которые табло показывает сейчас
  current: Record<number, number>;
  // Тот же раунд: номер раунда и вопрос не сменились
  isSameRound: boolean;
  previousOpen: number[];
  nextOpen: number[];
  stepMs: number;
};

// Номер клетки → задержка переворота, мс (спека 010, FR-7).
// Новые открытые клетки переворачиваются по очереди слева направо.
// Другой раунд — переворачивать нечего (в т. ч. отмена «Следующего раунда»).
// Ничего нового (отмена буквы, передача хода) — прежние задержки остаются, чтобы не оборвать идущий переворот:
// закрывшаяся при отмене клетка просто закрывается, класс переворота у неё не действует.
export const getFlipDelays = ({ current, isSameRound, previousOpen, nextOpen, stepMs }: FlipParams): Record<number, number> => {
  if (!isSameRound) {
    return {};
  }

  const opened = nextOpen.filter((number) => !previousOpen.includes(number)).sort((a, b) => a - b);

  if (opened.length === 0) {
    return current;
  }

  return Object.fromEntries(opened.map((number, index) => [number, index * stepMs]));
};
