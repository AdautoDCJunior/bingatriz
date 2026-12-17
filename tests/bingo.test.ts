import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardKey, generateCard } from '../src/server/card-engine.js';
import { type Card, FREE, cardNumbers, columnOf, columnRange, isWinning } from '../src/shared/bingo.js';

const SAMPLES = 2000;

for (const total of [30, 50, 75, 77, 100]) {
  test(`5x5 cards respect column ranges with ${total} numbers`, () => {
    for (let sample = 0; sample < SAMPLES; sample++) {
      const card = generateCard(total);
      assert.equal(card.length, 5);
      assert.equal(card[2][2], FREE);
      const numbers = cardNumbers(card);
      assert.equal(new Set(numbers).size, 24);
      card.forEach((row) =>
        row.forEach((cell, column) => {
          if (cell === FREE) return;
          const [start, end] = columnRange(column, total);
          assert.ok(cell !== null && cell >= start && cell <= end);
        }),
      );
    }
  });
}

test('90-ball cards have 15 numbers, 5 per row and 1 to 3 sorted per column', () => {
  for (let sample = 0; sample < SAMPLES; sample++) {
    const card = generateCard(90);
    assert.equal(card.length, 3);
    assert.equal(new Set(cardNumbers(card)).size, 15);
    card.forEach((row) => assert.equal(row.filter((cell) => cell !== null).length, 5));
    for (let column = 0; column < 9; column++) {
      const numbers = card.flatMap((row) => row[column] ?? []);
      assert.ok(numbers.length >= 1 && numbers.length <= 3);
      assert.deepEqual(numbers, [...numbers].sort((a, b) => a - b));
      numbers.forEach((number) => assert.equal(columnOf(number, 90), column));
    }
  }
});

test('every number belongs to exactly one column', () => {
  for (const total of [30, 75, 77, 90, 100]) {
    for (let number = 1; number <= total; number++) {
      const [start, end] = columnRange(columnOf(number, total), total);
      assert.ok(number >= start && number <= end);
    }
  }
});

test('cards do not repeat in a large sample', () => {
  const keys = new Set(Array.from({ length: 5000 }, () => cardKey(generateCard(75))));
  assert.equal(keys.size, 5000);
});

const card: Card = [
  [1, 16, 31, 46, 61],
  [2, 17, 32, 47, 62],
  [3, 18, FREE, 48, 63],
  [4, 19, 34, 49, 64],
  [5, 20, 35, 50, 65],
];

test('each pattern only wins with its own shape', () => {
  const row = [1, 16, 31, 46, 61];
  const column = [1, 2, 3, 4, 5];
  const diagonal = [1, 17, 49, 65];
  const antiDiagonal = [61, 47, 19, 5];
  assert.ok(isWinning(card, row, ['row']));
  assert.ok(!isWinning(card, row, ['column', 'diagonal', 'full']));
  assert.ok(isWinning(card, column, ['column']));
  assert.ok(!isWinning(card, column, ['row', 'diagonal', 'full']));
  assert.ok(isWinning(card, diagonal, ['diagonal']));
  assert.ok(isWinning(card, antiDiagonal, ['diagonal']));
  assert.ok(isWinning(card, [3, 18, 48, 63], ['row']));
  assert.ok(isWinning(card, cardNumbers(card), ['full']));
  assert.ok(!isWinning(card, cardNumbers(card).slice(1), ['full']));
});
