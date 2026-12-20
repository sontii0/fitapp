import assert from 'node:assert/strict';
import test from 'node:test';
import { Profile, profilesMatch } from './model';

const profile: Profile = {
  name: 'Ada', nickname: 'ada_fit', avatar: 0, age: 30, heightCm: 170, weightKg: 68,
  goal: 'muscle', experience: 'intermediate', days: [0, 2, 4], muscles: ['Квадрицепсы'],
};

test('program staleness tracks only inputs that affect generation', () => {
  assert.equal(profilesMatch(profile, { ...profile, name: 'Ada Lovelace', avatar: 2, heightCm: 172, weightKg: 70 }), true);
  assert.equal(profilesMatch(profile, { ...profile, goal: 'strength' }), false);
  assert.equal(profilesMatch(profile, { ...profile, days: [1, 3, 5] }), false);
  assert.equal(profilesMatch(profile, { ...profile, muscles: ['Бицепс'] }), false);
  assert.equal(profilesMatch(profile, { ...profile, age: 31 }), false);
});
