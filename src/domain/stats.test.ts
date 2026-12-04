import { currentStreak, longestStreak, weeklyMinutes } from './stats';
import type { SessionRecord } from './types';
import { MIN, T0 } from '../test/helpers';

const DAY = 24 * 60 * MIN;
const s = (id: string, endedAt: number, minutes = 25, status: SessionRecord['status'] = 'completed'): SessionRecord => ({
  id, kind: 'focus', minutes, startedAt: endedAt - minutes * MIN, endedAt, status, taskId: null, coins: 0, xp: 0,
});

describe('streaks and weekly stats', () => {
  it('counts consecutive days and keeps yesterday’s streak alive today', () => {
    const sessions = [s('a', T0 - 2 * DAY), s('b', T0 - DAY), s('c', T0)];
    expect(currentStreak(sessions, T0)).toBe(3);
    expect(currentStreak(sessions.slice(0, 2), T0)).toBe(2);
    expect(currentStreak(sessions.slice(0, 1), T0)).toBe(0);
  });

  it('ignores cancelled sessions', () => {
    expect(currentStreak([s('a', T0, 25, 'cancelled')], T0)).toBe(0);
  });

  it('finds the longest streak', () => {
    const sessions = [0, 1, 2, 5, 6].map((d) => s(`d${d}`, T0 + d * DAY));
    expect(longestStreak(sessions)).toBe(3);
  });

  it('sums minutes for the last seven days', () => {
    const week = weeklyMinutes([s('a', T0, 25), s('b', T0, 50), s('c', T0 - 3 * DAY, 60), s('old', T0 - 10 * DAY, 60)], T0);
    expect(week).toHaveLength(7);
    expect(week[6].minutes).toBe(75);
    expect(week[3].minutes).toBe(60);
    expect(week.reduce((a, d) => a + d.minutes, 0)).toBe(135);
  });
});
