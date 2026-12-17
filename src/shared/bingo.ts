export const FREE = 0;
export const MIN_TOTAL = 30;
export const MAX_TOTAL = 100;
export const TRADITIONAL_TOTAL = 90;

export type Cell = number | null;
export type Card = Cell[][];
export type Pattern = 'row' | 'column' | 'diagonal' | 'full';

export function isTraditional(total: number) {
  return total === TRADITIONAL_TOTAL;
}

export function columnCount(total: number) {
  return isTraditional(total) ? 9 : 5;
}

export function columnRange(column: number, total: number): [number, number] {
  if (isTraditional(total)) {
    return [column === 0 ? 1 : column * 10, column === 8 ? 90 : column * 10 + 9];
  }
  return [Math.floor((column * total) / 5) + 1, Math.floor(((column + 1) * total) / 5)];
}

export function columnOf(number: number, total: number) {
  for (let column = 0; column < columnCount(total); column++) {
    if (number <= columnRange(column, total)[1]) return column;
  }
  return columnCount(total) - 1;
}

export function ballLetter(number: number, total: number) {
  return isTraditional(total) ? '' : 'BINGO'[columnOf(number, total)];
}

export function cardNumbers(card: Card) {
  return card.flat().filter((cell): cell is number => cell !== null && cell !== FREE);
}

export function isWinning(card: Card, numbers: Iterable<number>, patterns: Pattern[]) {
  const called = new Set(numbers);
  const hit = (cell: Cell) => cell === null || cell === FREE || called.has(cell);
  const columns = card[0].map((_, column) => card.map((row) => row[column]));

  return patterns.some((pattern) => {
    if (pattern === 'full') return card.every((row) => row.every(hit));
    if (pattern === 'row') return card.some((row) => row.every(hit));
    if (pattern === 'column') return columns.some((column) => column.every(hit));
    return (
      card.every((row, index) => hit(row[index])) ||
      card.every((row, index) => hit(row[row.length - 1 - index]))
    );
  });
}
