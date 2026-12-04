import { createTimer, elapsedMs, endsAt, formatClock, isFinished, pauseTimer, remainingMs, resumeTimer } from './timer';
import { MIN, T0 } from '../test/helpers';

describe('timestamp timer', () => {
  it('counts down from absolute timestamps', () => {
    const t = createTimer('a', 'focus', 25, T0);
    expect(remainingMs(t, T0)).toBe(25 * MIN);
    expect(remainingMs(t, T0 + 10 * MIN)).toBe(15 * MIN);
    expect(isFinished(t, T0 + 25 * MIN)).toBe(true);
    expect(remainingMs(t, T0 + 99 * MIN)).toBe(0);
    expect(endsAt(t)).toBe(T0 + 25 * MIN);
  });

  it('pauses and resumes without losing or gaining time', () => {
    let t = createTimer('a', 'focus', 25, T0);
    t = pauseTimer(t, T0 + 5 * MIN);
    // time keeps passing while paused but the timer stays frozen
    expect(remainingMs(t, T0 + 60 * MIN)).toBe(20 * MIN);
    expect(endsAt(t)).toBeNull();
    t = resumeTimer(t, T0 + 60 * MIN);
    expect(remainingMs(t, T0 + 60 * MIN)).toBe(20 * MIN);
    expect(endsAt(t)).toBe(T0 + 80 * MIN);
    // second pause/resume cycle accumulates correctly
    t = resumeTimer(pauseTimer(t, T0 + 70 * MIN), T0 + 75 * MIN);
    expect(elapsedMs(t, T0 + 75 * MIN)).toBe(15 * MIN);
  });

  it('ignores double pause / resume', () => {
    let t = createTimer('a', 'focus', 25, T0);
    t = pauseTimer(t, T0 + MIN);
    expect(pauseTimer(t, T0 + 2 * MIN)).toBe(t);
    const r = resumeTimer(t, T0 + 3 * MIN);
    expect(resumeTimer(r, T0 + 4 * MIN)).toBe(r);
  });

  it('recovers after the app is closed and reopened (serialised state)', () => {
    const t = createTimer('a', 'focus', 50, T0);
    const stored = JSON.parse(JSON.stringify(t));
    // "reopen" 20 minutes later: still correct
    expect(remainingMs(stored, T0 + 20 * MIN)).toBe(30 * MIN);
    // reopen after the end: finished
    expect(isFinished(stored, T0 + 51 * MIN)).toBe(true);
    // a paused timer stays paused across reloads
    const paused = JSON.parse(JSON.stringify(pauseTimer(t, T0 + 10 * MIN)));
    expect(remainingMs(paused, T0 + 500 * MIN)).toBe(40 * MIN);
  });

  it('formats the clock', () => {
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(61_000)).toBe('01:01');
    expect(formatClock(500)).toBe('00:01');
    expect(formatClock(90 * MIN)).toBe('1:30:00');
  });
});
