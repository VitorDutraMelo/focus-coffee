import { describe, expect, it } from 'vitest';
import { enqueuePopup, MAX_LOCAL_POPUPS, newlyDoneMissions, nextPopup, popupKey, removePopup, type LocalPopup, type PopupCandidates } from './popups';

const none: PopupCandidates = { reward: false, achievement: false, celebration: false, local: [], userModalOpen: false };
const brk: LocalPopup = { kind: 'breakDone', id: 'b1', focusMinutes: 25 };
const lvl: LocalPopup = { kind: 'levelUp', id: '5', level: 5 };
const buy: LocalPopup = { kind: 'purchase', id: 'premium#1', product: 'premium' };

describe('pop-up queue', () => {
  it('shows a single pop-up, in a fixed order', () => {
    const all = { reward: true, achievement: true, celebration: true, local: [brk, lvl, buy], userModalOpen: false };
    expect(nextPopup(all)).toEqual(buy);
    expect(nextPopup({ ...all, local: [brk, lvl] })).toEqual({ kind: 'reward' });
    expect(nextPopup({ ...all, reward: false, local: [brk, lvl] })).toEqual({ kind: 'achievement' });
    expect(nextPopup({ ...all, reward: false, achievement: false, local: [brk, lvl] })).toEqual({ kind: 'celebration' });
    expect(nextPopup({ ...none, local: [brk, lvl] })).toEqual(lvl);
    expect(nextPopup({ ...none, local: [brk] })).toEqual(brk);
    expect(nextPopup(none)).toBeNull();
  });
  it('waits while a dialog opened by the user is on screen', () => {
    expect(nextPopup({ ...none, reward: true, userModalOpen: true })).toBeNull();
  });
  it('never queues the same pop-up twice and keeps the queue short', () => {
    let q = enqueuePopup([], brk);
    q = enqueuePopup(q, { ...brk });
    expect(q).toHaveLength(1);
    for (let i = 0; i < 20; i++) q = enqueuePopup(q, { kind: 'levelUp', id: String(i), level: i });
    expect(q).toHaveLength(MAX_LOCAL_POPUPS);
    expect(removePopup([brk, lvl], 'breakDone', 'b1')).toEqual([lvl]);
  });
  it('gives each pop-up a stable key', () => {
    expect(popupKey({ kind: 'reward' })).toBe('reward');
    expect(popupKey(brk)).toBe('breakDone:b1');
    expect(popupKey(null)).toBeNull();
  });
  it('announces a mission once, when it becomes ready to claim', () => {
    const before = new Set(['d:1:a']);
    const list = [
      { key: 'd:1:a', done: true, claimed: false },
      { key: 'd:1:b', done: true, claimed: false },
      { key: 'd:1:c', done: false, claimed: false },
      { key: 'd:1:d', done: true, claimed: true },
    ];
    expect(newlyDoneMissions(before, list)).toEqual(['d:1:b']);
  });
});
