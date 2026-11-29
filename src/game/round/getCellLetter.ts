// Буква клетки по сквозному номеру — нумерация та же, что в getWordCells: считаются только буквы
export const getCellLetter = ({ answer, cellNumber }: { answer: string; cellNumber: number }): string | null =>
  [...answer.replace(/[^А-ЯЁ]/g, '')][cellNumber - 1] ?? null;
