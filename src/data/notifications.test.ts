import assert from 'node:assert/strict';
import test from 'node:test';
import { AppNotification, buildWorkoutNotification, countUnreadNotifications, DEFAULT_NOTIFICATION_SETTINGS } from './notifications';

const event = { id: 'session-42', title: 'Full Body', finishedAt: '2026-12-20T18:00:00.000Z', completedSets: 18 };

test('notifications are created only from a real saved workout event and respect the user setting', () => {
  const notice = buildWorkoutNotification(event, DEFAULT_NOTIFICATION_SETTINGS);
  assert.ok(notice);
  assert.equal(notice.id, 'workout-completed:session-42');
  assert.match(notice.body, /18 выполненных подходов/);
  assert.equal(buildWorkoutNotification(event, { workoutCompleted: false }), null);
});

test('unread badge counts stored unread events only', () => {
  const notices: AppNotification[] = [
    { id: 'a', type: 'workout_completed', title: 'Done', body: '1', createdAt: '2026-12-20T10:00:00Z', readAt: null, target: 'workouts' },
    { id: 'b', type: 'workout_completed', title: 'Done', body: '2', createdAt: '2026-12-20T11:00:00Z', readAt: '2026-12-20T11:02:00Z', target: 'workouts' },
  ];
  assert.equal(countUnreadNotifications(notices), 1);
  assert.equal(countUnreadNotifications([]), 0);
});
