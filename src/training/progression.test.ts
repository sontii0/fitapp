import assert from 'node:assert/strict';
import test from 'node:test';
import { SessionExercise } from './sessions';
import { qualifiesForLoadSuggestion } from './progression';

const fullTen: SessionExercise = {
  name: 'Тяга', part: 'Спина', prescribedSets: 2, targetReps: '6–10', techniqueConfirmed: true,
  sets: [{ weightKg: '40', reps: '10', done: true }, { weightKg: '40', reps: '10', done: true }],
};

test('load suggestion requires every prescribed set at the upper rep limit and a user technique confirmation', () => {
  assert.equal(qualifiesForLoadSuggestion(fullTen), true);
  assert.equal(qualifiesForLoadSuggestion({ ...fullTen, techniqueConfirmed: false }), false);
  assert.equal(qualifiesForLoadSuggestion({ ...fullTen, sets: [...fullTen.sets.slice(0, 1), { ...fullTen.sets[1], reps: '9' }] }), false);
  assert.equal(qualifiesForLoadSuggestion({ ...fullTen, sets: [{ ...fullTen.sets[0], done: false }, fullTen.sets[1]] }), false);
  assert.equal(qualifiesForLoadSuggestion({ ...fullTen, sets: [fullTen.sets[0]] }), false);
  assert.equal(qualifiesForLoadSuggestion({ ...fullTen, sets: [{ ...fullTen.sets[0], weightKg: '' }, fullTen.sets[1]] }), false);
  assert.equal(qualifiesForLoadSuggestion({ ...fullTen, targetReps: 'AMRAP' }), false);
});
