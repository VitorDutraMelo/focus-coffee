import { coinsForMinutes, isValidCustomMinutes, levelFromXp, xpForMinutes, xpToNext } from './economy';

describe('reward calculation', () => {
  it('pays the official preset rewards', () => {
    expect(coinsForMinutes(25)).toBe(15);
    expect(coinsForMinutes(50)).toBe(35);
    expect(coinsForMinutes(60)).toBe(50);
  });

  it('interpolates custom durations proportionally and rounds down', () => {
    expect(coinsForMinutes(5)).toBe(3); // 5 × 15/25
    expect(coinsForMinutes(10)).toBe(6);
    expect(coinsForMinutes(30)).toBe(19); // 15 + 5 × 20/25
    expect(coinsForMinutes(55)).toBe(42); // 35 + 5 × 15/10 = 42.5
    expect(coinsForMinutes(90)).toBe(75); // 50 + 30 × 50/60
    expect(coinsForMinutes(180)).toBe(150);
  });

  it('is monotonic: longer sessions never pay less', () => {
    let prev = 0;
    for (let m = 1; m <= 180; m++) {
      const c = coinsForMinutes(m);
      expect(c).toBeGreaterThanOrEqual(prev);
      prev = c;
    }
  });

  it('caps at the maximum custom duration and rejects nonsense', () => {
    expect(coinsForMinutes(500)).toBe(coinsForMinutes(180));
    expect(coinsForMinutes(0)).toBe(0);
    expect(coinsForMinutes(-10)).toBe(0);
    expect(coinsForMinutes(Number.NaN)).toBe(0);
  });

  it('validates custom minutes', () => {
    expect(isValidCustomMinutes(5)).toBe(true);
    expect(isValidCustomMinutes(180)).toBe(true);
    expect(isValidCustomMinutes(4)).toBe(false);
    expect(isValidCustomMinutes(181)).toBe(false);
    expect(isValidCustomMinutes(12.5)).toBe(false);
  });
});

describe('progression', () => {
  it('gives 1 XP per focused minute', () => {
    expect(xpForMinutes(25)).toBe(25);
  });

  it('computes levels from total XP', () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, current: 0, needed: 100 });
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100)).toMatchObject({ level: 2, current: 0, needed: 150 });
    expect(levelFromXp(250)).toMatchObject({ level: 3, current: 0, needed: 200 });
    expect(levelFromXp(260).progress).toBeCloseTo(10 / 200);
    expect(xpToNext(12)).toBe(650);
  });
});
