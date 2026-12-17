import { randomInt } from 'node:crypto';
import { type Card, type Cell, FREE, cardNumbers, columnRange, isTraditional } from '../shared/bingo.js';

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const target = randomInt(index + 1);
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

function pick(column: number, total: number, amount: number) {
  const [start, end] = columnRange(column, total);
  const range = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  return shuffle(range).slice(0, amount);
}

function generateClassic(total: number): Card {
  const columns = Array.from({ length: 5 }, (_, column) => pick(column, total, 5));
  return Array.from({ length: 5 }, (_, row) =>
    columns.map((column, index) => (row === 2 && index === 2 ? FREE : column[row])),
  );
}

function generateTraditional(total: number): Card {
  const counts = Array<number>(9).fill(1);
  for (let extra = 0; extra < 6; extra++) {
    const open = counts.flatMap((count, column) => (count < 3 ? [column] : []));
    counts[open[randomInt(open.length)]]++;
  }

  const card: Card = Array.from({ length: 3 }, () => Array<Cell>(9).fill(null));
  const capacity = [5, 5, 5];
  const fullestFirst = shuffle([...counts.keys()]).sort((a, b) => counts[b] - counts[a]);

  for (const column of fullestFirst) {
    const rows = shuffle([0, 1, 2])
      .sort((a, b) => capacity[b] - capacity[a])
      .slice(0, counts[column])
      .sort((a, b) => a - b);
    const numbers = pick(column, total, counts[column]).sort((a, b) => a - b);
    rows.forEach((row, index) => {
      card[row][column] = numbers[index];
      capacity[row]--;
    });
  }
  return card;
}

export function generateCard(total: number) {
  return isTraditional(total) ? generateTraditional(total) : generateClassic(total);
}

export function cardKey(card: Card) {
  return cardNumbers(card)
    .sort((a, b) => a - b)
    .join('-');
}
