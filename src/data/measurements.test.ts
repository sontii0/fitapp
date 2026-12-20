import assert from 'node:assert/strict';
import test from 'node:test';
import { BodyMeasurement, measurementsForPeriod } from './measurements';

const sample = (date: string, weightKg: number): BodyMeasurement => ({ id: date, date, weightKg, updatedAt: `${date}T09:00:00.000Z` });

test('body-mass history filters to the selected calendar period without creating synthetic points', () => {
  const values = [sample('2026-11-01', 80), sample('2026-12-15', 79), sample('2026-12-20', 78.5), sample('2026-12-21', 77)];
  const now = new Date(2026, 11, 20, 15);
  assert.deepEqual(measurementsForPeriod(values, 7, now).map((item) => item.date), ['2026-12-15', '2026-12-20']);
  assert.deepEqual(measurementsForPeriod(values, 'all', now).map((item) => item.date), ['2026-11-01', '2026-12-15', '2026-12-20']);
});
