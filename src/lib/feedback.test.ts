import { describe, expect, it } from 'vitest';
import { decideFeedback, VIBRATION, type FeedbackInput } from './feedback';

const base: FeedbackInput = { event: 'focusDone', sound: true, vibrate: true, chime: 'soft', ringer: 'normal', dnd: false };

describe('sound and vibration decisions', () => {
  it('plays the chosen chime and vibrates in normal mode', () => {
    expect(decideFeedback(base)).toEqual({ sound: 'soft', vibration: VIBRATION.focusDone });
  });
  it('uses distinct sounds for break end, reward and achievement', () => {
    expect(decideFeedback({ ...base, event: 'breakDone' }).sound).toBe('breakEnd');
    expect(decideFeedback({ ...base, event: 'reward' }).sound).toBe('coin');
    expect(decideFeedback({ ...base, event: 'achievement' }).sound).toBe('achievement');
  });
  it('respects the sound and vibration toggles separately', () => {
    expect(decideFeedback({ ...base, sound: false })).toEqual({ sound: null, vibration: VIBRATION.focusDone });
    expect(decideFeedback({ ...base, vibrate: false })).toEqual({ sound: 'soft', vibration: null });
  });
  it('follows the phone: vibrate mode mutes sound, silent mode and Do Not Disturb mute everything', () => {
    expect(decideFeedback({ ...base, ringer: 'vibrate' })).toEqual({ sound: null, vibration: VIBRATION.focusDone });
    expect(decideFeedback({ ...base, ringer: 'silent' })).toEqual({ sound: null, vibration: null });
    expect(decideFeedback({ ...base, dnd: true })).toEqual({ sound: null, vibration: null });
  });
  it('never plays a timer sound late (the notification already told the user)', () => {
    expect(decideFeedback({ ...base, late: true })).toEqual({ sound: null, vibration: null });
    expect(decideFeedback({ ...base, event: 'breakDone', late: true })).toEqual({ sound: null, vibration: null });
    expect(decideFeedback({ ...base, event: 'reward', late: true }).sound).toBe('coin');
  });
  it('the web (unknown ringer) only follows the app settings', () => {
    expect(decideFeedback({ ...base, ringer: 'unknown' }).sound).toBe('soft');
  });
});
