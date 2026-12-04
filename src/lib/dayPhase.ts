export type DayPhase = 'morning' | 'afternoon' | 'evening' | 'night';

/** Café lighting follows the device's local clock. */
export function dayPhaseAt(ts: number): DayPhase {
  const h = new Date(ts).getHours();
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20) return 'evening';
  return 'night';
}
