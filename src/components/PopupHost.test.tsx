// The pop-up queue in the real app: one dialog at a time, in order, nothing stacked.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import App from '../App';
import { closeDb, saveState } from '../storage/db';
import { onboarded } from '../test/helpers';
import { pushPopup, resetPopups } from '../lib/popups';

beforeAll(() => {
  window.scrollTo = () => undefined;
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never;
});

beforeEach(async () => {
  await closeDb();
  globalThis.indexedDB = new IDBFactory();
  window.location.hash = '';
  resetPopups();
});

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('pop-up queue in the app', () => {
  it('shows the reward first, then the achievement, then the break pop-up — never two at once', async () => {
    const s = onboarded(Date.now());
    await saveState({ ...s, settings: { ...s.settings, sound: false }, pendingReward: { sessionId: 'x', coins: 12, xp: 25, leveledUpTo: null }, pendingAchievements: ['firstCoffee'] }, 0);
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Complete' })).toBeTruthy();
    act(() => pushPopup({ kind: 'breakDone', id: 'b1', focusMinutes: 25 }));
    await wait(50);
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.queryByText('Achievement unlocked!')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    // The reward leaves first; the achievement arrives only after the gap.
    await wait(50);
    expect(screen.queryByText('Achievement unlocked!')).toBeNull();
    expect(await screen.findByText('Achievement unlocked!', {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText('Break over!', {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });
});

describe('V1.2.1 pop-ups', () => {
  const update = { version: '1.2.2', beta: false, notes: 'Better reminders', apkUrl: 'https://github.com/VitorDutraMelo/focus-coffee-downloads/releases/download/v1.2.2/focus-coffee-1.2.2-debug.apk', pageUrl: 'https://github.com/VitorDutraMelo/focus-coffee-downloads/releases/tag/v1.2.2', publishedAt: null };

  it('update available: current and new version, notes; "Later" remembers the version', async () => {
    localStorage.removeItem('fc-update');
    await saveState(onboarded(Date.now()), 0);
    render(<App />);
    await screen.findAllByText('Focus Coffee');
    act(() => pushPopup({ kind: 'update', id: '1.2.2', update }));
    expect(await screen.findByText('A new version is available')).toBeTruthy();
    expect(screen.getByText('1.2.2')).toBeTruthy();
    expect(screen.getByText('Better reminders')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(JSON.parse(localStorage.getItem('fc-update')!).dismissed).toBe('1.2.2');
  });

  it('the update pop-up waits while a focus session runs', async () => {
    const now = Date.now();
    const s = onboarded(now);
    await saveState({ ...s, activeTimer: { id: 'f1', kind: 'focus', minutes: 25, startedAt: now, pausedAt: null, pausedTotalMs: 0, taskId: null } }, 0);
    render(<App />);
    await screen.findAllByText('Focus Coffee');
    act(() => pushPopup({ kind: 'update', id: '1.2.2', update }));
    await wait(1500);
    expect(screen.queryByText('A new version is available')).toBeNull();
    expect(screen.queryAllByRole('dialog')).toHaveLength(0);
  });
});
