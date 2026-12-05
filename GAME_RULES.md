# Focus Coffee — Game Rules (V1.0)

Coins and XP are **virtual**. They have no monetary value, cannot be bought, sold or exchanged, and exist only on the player's device.

The rules are implemented in [`src/domain/economy.ts`](src/domain/economy.ts) and [`src/domain/game.ts`](src/domain/game.ts) and covered by automated tests. Keep this document and the code in sync.

## 1. Focus sessions

| Duration | Coins | XP |
|---|---|---|
| 25 min | **15** | 25 |
| 50 min | **35** | 50 |
| 60 min | **50** | 60 |
| Custom (5–180 min) | proportional rule below | 1 per minute |

### Custom duration rule
Coins are a piecewise-linear curve through the official presets, **rounded down**:

- 0 → 25 min: `minutes × 15/25` (0.6 coins/min)
- 25 → 50 min: `15 + (minutes − 25) × 20/25` (0.8 coins/min)
- 50 → 60 min: `35 + (minutes − 50) × 15/10` (1.5 coins/min)
- above 60 min: `50 + (minutes − 60) × 50/60` (≈0.83 coins/min), capped at 180 min

Examples: 5 → 3, 10 → 6, 30 → 19, 45 → 31, 55 → 42, 90 → 75, 120 → 100, 180 → 150.
Longer sessions never pay less than shorter ones (tested).

### When a session pays
- Only when the timer actually reaches zero. The clock is computed from saved timestamps, so a session that ends while the app is closed or the phone is locked is credited when the app is opened again (dated at its real end time).
- **Cancelled sessions pay nothing** (they are kept in the history as "Cancelled").
- Paused time does not count; the end time moves forward by the length of the pause.
- **Breaks** (5 or 15 min) never pay coins or XP.
- **One reward per session**: each session has a unique id; if a session id already has a history record or a transaction, it is never paid again (protects against double ticks, multiple tabs and restored data).
- Only one timer can run at a time.

## 2. Tasks
- Tasks never pay coins in V1. This prevents farming by creating and completing tasks repeatedly.
- A task can be linked to a focus session; completed sessions add their minutes to the task's "focused minutes".

## 3. Wallet and shop
- The balance can never be negative: a purchase is refused if the balance is lower than the price.
- Each item can be bought once. Bought items stay in the inventory forever.
- Buying an item equips it immediately. Exactly one item per category is equipped; replaced items can be re-equipped at any time for free.
- Every earning and every purchase is recorded as a transaction.
- New players receive a free starter café: one item in each of the 8 categories (tables, chairs, plants, lighting, machines, decor, walls, floors).
- Catalogue: 27 items (8 free starters + 19 to buy), prices 200–1,200 coins.

## 3b. Premium, theme packs and ads (V1.2, Android app)
- Coins still cannot be bought with money. Everything sold for coins stays sold for coins; no free item was moved behind a payment.
- **Premium** (Google Play subscription; reference prices £2.99/month and £24.99/year, Google Play shows the localised price): no ads, the exclusive Starlight collection (5 items) and more coins (below).
- **Premium coin rule** — the only rule that changes how many coins anyone receives: a completed focus session pays `base + floor(base × 10%)` while Premium is active at the moment the session completes, where `base` is the normal reward from section 1. Examples: 25 min → 15 + 1 = 16; 50 min → 35 + 3 = 38; 60 min → 50 + 5 = 55. Breaks, missions, achievements, rewarded videos and every other source pay exactly the same as for free players, and the bonus is never applied retroactively. When Premium ends, new sessions pay the normal amount; coins already earned are kept.
- **Theme packs** (one-time Google Play purchases, 5 items each): Japanese Coffee, London Coffee, Christmas Coffee and Luxury Coffee.
- Paid items cannot be bought with coins and are never stored as "owned": access comes from purchases verified with Google Play. When Premium ends or a pack is refunded, its equipped items are swapped back to the free starter item (or emptied for optional slots); coins and progress are kept.
- Purchases are never part of a backup file; they are restored from the Google Play account.
- **Rewarded video** (optional, the only ad format): +25 coins, up to 5 per day (resets at local midnight); each reward is paid once, only when the video is watched to the end. It is never offered while a focus session is running or paused, and it never starts by itself.
- There are no interstitial, banner or app-open ads. Premium users see no ads at all. The web app has no ads and no purchases.

## 4. Levels
- 1 XP per completed focus minute.
- Going from level *n* to *n + 1* needs `100 + (n − 1) × 50` XP (100, 150, 200, 250…).

## 5. Streaks
- A day counts when at least one focus session is completed that local calendar day.
- The current streak is the number of consecutive days up to today; it stays alive today if yesterday counted.
- The best streak is the longest run ever recorded.

## 6. Achievements

| Achievement | Requirement |
|---|---|
| First Coffee | Complete 1 focus session |
| Productive Day | Complete 3 focus sessions on the same day |
| Task Master | Complete 10 tasks |
| Cozy Upgrade | Make the first purchase |
| On Fire | Focus 7 consecutive days |
| Coffee Lover | Complete 10 focus sessions |
| Deep Focus | Accumulate 10 hours (600 min) of focus |
| Coffee Master | Complete 50 focus sessions |

Achievements are permanent once unlocked (un-ticking a task does not remove Task Master).
