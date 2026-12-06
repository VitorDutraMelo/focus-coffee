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
