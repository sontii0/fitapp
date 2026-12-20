import assert from 'node:assert/strict';
import test from 'node:test';
import { FoodLog, localDateKey, totalsFor } from './nutrition';

const makeLog = (id: string, grams: number, per100: FoodLog['per100']): FoodLog => ({
  id, date: '2026-12-20', meal: 'lunch', name: id, grams, per100, updatedAt: '2026-12-20T12:00:00.000Z',
});

test('nutrition totals scale user-entered values by portion size without inventing targets', () => {
  const result = totalsFor([
    makeLog('food-a', 50, { kcal: 200, protein: 10, carbs: 20, fat: 4 }),
    makeLog('food-b', 150, { kcal: 80, protein: 2, carbs: 15, fat: 1 }),
  ]);
  assert.equal(result.kcal, 220);
  assert.equal(result.protein, 8);
  assert.equal(result.carbs, 32.5);
  assert.equal(result.fat, 3.5);
  assert.deepEqual(totalsFor([]), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
});

test('nutrition date keys use local calendar days and zero padding', () => {
  assert.equal(localDateKey(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
  assert.equal(localDateKey(new Date(2026, 11, 20, 0, 5)), '2026-12-20');
});
