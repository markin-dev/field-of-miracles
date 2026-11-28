// Зазоры зависят от размера клетки: так на табло и пульте слово выглядит одинаково при любом масштабе.
// 5 % с округлением вниз — чтобы 20 клеток по 90 px с зазорами влезли в 1880 px (спека 003, NFR-1)
export const getCellGap = (cellSize: number): number => Math.max(4, Math.floor(cellSize * 0.05));

export const getWordGap = (cellSize: number): number => Math.round(cellSize / 2);

export const getLineGap = (cellSize: number): number => getCellGap(cellSize) * 2;
