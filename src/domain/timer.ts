// Timestamp-based timer. The remaining time is always derived from absolute epoch
// timestamps, so it stays correct across tab switches, screen locks and app restarts.
// setInterval is only used by the UI to re-render; it is never the source of truth.

import type { ActiveTimer, TimerKind } from './types';

export function createTimer(
  id: string,
  kind: TimerKind,
  minutes: number,
  now: number,
  taskId: string | null = null,
): ActiveTimer {
  return { id, kind, minutes, startedAt: now, pausedAt: null, pausedTotalMs: 0, taskId };
}

export function durationMs(t: ActiveTimer): number {
  return t.minutes * 60_000;
}

export function elapsedMs(t: ActiveTimer, now: number): number {
  const end = t.pausedAt ?? now;
  return Math.max(0, end - t.startedAt - t.pausedTotalMs);
}

export function remainingMs(t: ActiveTimer, now: number): number {
  return Math.max(0, durationMs(t) - elapsedMs(t, now));
}

export function isFinished(t: ActiveTimer, now: number): boolean {
  return remainingMs(t, now) <= 0;
}

export function isPaused(t: ActiveTimer): boolean {
  return t.pausedAt !== null;
}

export function pauseTimer(t: ActiveTimer, now: number): ActiveTimer {
  if (t.pausedAt !== null || isFinished(t, now)) return t;
  return { ...t, pausedAt: now };
}

export function resumeTimer(t: ActiveTimer, now: number): ActiveTimer {
  if (t.pausedAt === null) return t;
  return { ...t, pausedAt: null, pausedTotalMs: t.pausedTotalMs + Math.max(0, now - t.pausedAt) };
}

/** Epoch ms at which a running timer ends (null while paused). */
export function endsAt(t: ActiveTimer): number | null {
  if (t.pausedAt !== null) return null;
  return t.startedAt + t.pausedTotalMs + durationMs(t);
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
