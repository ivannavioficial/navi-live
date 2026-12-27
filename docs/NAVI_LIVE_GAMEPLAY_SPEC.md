# NAVI Live — NAVI DESTINY gameplay foundation

## Scope of this branch

This branch records the approved game rules and shared configuration for the next implementation stage. It is intentionally based on the approved `home-pro-luxury` branch. It does not replace the HOME artwork, modify THE GOLDEN ROOM, or claim that multiplayer services are already online.

## Product direction

NAVI Live is an 18+ social game experience. The bottle game is the center of the experience: people meet through short, structured rounds rather than unmoderated open voice rooms. Keep the interface premium, warm, realistic and elegant, with balanced purple and gold lighting (neither very dark nor bright like a kitchen).

## NAVI DESTINY round

1. A luminous gold selector ring chooses two eligible players around the table.
2. Selection should be fair. A player selected in a round has their selection probability reduced by 90% for the next two rounds, then normal probability returns.
3. The two selected players choose one of three activities:
   - **Cards of Destiny:** each privately chooses one of six cards; choices reveal together after 8 seconds. Matching cards give +10 points to each player. Different cards give 0. No penalty.
   - **Kiss:** each privately accepts or refuses. The kiss animation and +10 points happen only when both accept. If either refuses, there is no kiss and no penalty.
   - **Balloon challenge:** a 3-second quick challenge. Compare balloons popped; the winner receives +5 points. This is a local prototype rule until a server-authoritative game engine exists.
4. Show both profile photos, the result, points and level progress. Show a level-up/reward animation when earned, then return to the table after 3 seconds.

## Cards

The six cards are Heart, Rose, Kiss, Ring, Crown and Star. They should be visually distinct, romantic and premium, using elegant purple/gold styling. The card choice must remain private until the simultaneous reveal.

## Levels and points

Use cumulative level thresholds: L1 0, L2 100, L3 250, L4 450, L5 700, L6 1,000, L7 1,400, L8 1,900, L9 2,500 and L10 3,200 points.

Point awards:
- Join a game round: +1
- Mutual accepted kiss: +10 to each participant
- Matching cards: +10 to each participant
- Win balloon challenge: +5

Points are earned by playing, never purchased with NAVICOIN. Bottle multipliers apply only to points actually earned through game actions; merely staying in a room does not award points.

Level rewards: L2 Rose, L3 Heart, L4 Kiss, L5 VIP glasses, L6 Ring, L7 Hat, L8 Crown, L9 Gold frame, L10 VIP special effect.

## Bottle variants

- Classic: x1, unlimited.
- Royal: x2, 10 minutes.
- Black Diamond: x3, 20 minutes.
- Diamond Gold: x5, 30 minutes.

The selected bottle and countdown are visible to everyone in the room. A room uses one shared multiplier at a time. Players may leave at any time; no coercive stay requirement.

## Gifts

A gift sends an arrival animation and then appears as a small 3D-style object beside the recipient's avatar for the rest of that room session. New gifts add to the existing display in a compact, elegant arrangement. Gifts disappear when the recipient leaves the room; there is no permanent profile gift collection. Sending gifts spends NAVICOIN but grants no level points.

## Relationships and private interaction

- Friend request requires acceptance.
- Sympathy can be expressed with a heart.
- Engagement proposal requires both players to confirm.
- Marriage is a special mutual-consent celebration.
- Private messages should be discreet, should not cover the table or game, and should support notifications, block/report controls and a setting to disable incoming private messages.

## Music dedications

Music is **dedication-only**; no continuous background music. A player chooses a track from a properly licensed in-app catalog, dedicates it to another player with an optional message, and the room hears it. Requests enter a queue to prevent overlap. Dedications spend NAVICOIN. Do not implement YouTube audio extraction or hidden/background playback; YouTube can only be offered as a normal external link if separately designed.

## Rooms and safety

Public and private game rooms should be dynamically listed and searchable. Room creation, membership, host transfer and cleanup must ultimately be server-managed so a room does not disappear merely because its creator disconnects. Avoid unmoderated always-on voice chat; prioritize game turns, text chat, private messages, block/report and moderation.

## Architecture and implementation boundary

The current `App.js` contains local demo state: rooms, participants, points, gifts and chat are not shared across devices and are not secure/authoritative. The constants in `src/naviDestinyConfig.js` are the agreed source of truth for game values. Before real launch, implement server-authoritative selection, timers, consent, scoring, NAVICOIN debits, purchases, gift ownership/display, room presence, private messaging, account security and age verification. Never trust a client-side balance, score, timer or random selection for paid or competitive actions.

## Explicitly not included yet

- 4v4/team modes: parked until the core bottle game is working and tested.
- YouTube-synchronized audio: excluded.
- Real-time multiplayer, real accounts, real payments, music licenses and 18+ verification: not implemented by this configuration-only foundation.


## Realtime backend contract — implementation checklist

This contract defines the boundary between the Expo client and the future realtime service. It is a specification, not a claim that a server is connected. The backend provider is not selected in this branch; do not add provider credentials or pretend local state is online.

### Authority and identity
- Every player has an authenticated account ID. The server derives sender identity from the authenticated session; it never accepts a client-supplied player ID as proof.
- The server owns room membership, host/moderator role, presence, game phase, selected players, private choices, timers, score, level, bottle multiplier, NAVICOIN ledger and gift delivery.
- The client may request an action, but only renders accepted server events. Client clocks, random numbers, point totals, wallet balances and purchase-success messages are never authoritative.
- Each mutating request carries a unique requestId. The server makes retries idempotent and rejects duplicate awards/debits.

### Room lifecycle and dynamic capacity
- createRoom creates a server-generated room ID and applies server-enforced capacity and access settings.
- listRooms returns paginated, searchable public rooms with occupancy, capacity, game status and open seats. Private rooms never appear in public results.
- joinRoom and leaveRoom are atomic membership operations. A player cannot occupy two seats in the same room or exceed capacity through concurrent joins.
- Capacity is a deployment setting, not a fixed number of rooms. The service may create as many rooms as resources allow; it must return a clear retry/queue response if service capacity is reached rather than silently dropping players.
- The host is a room role, not the room owner. On host disconnect, the server transfers host to an eligible active member. The room closes only when empty and its server-side inactivity grace period expires.
- Presence uses server heartbeats and expiry. A lost connection does not immediately remove a player during a short reconnect grace period.

### Game event flow
1. round.start — server validates room state and eligible players, chooses two fairly, and records the round ID.
2. challenge.select — selected players choose Cards, Kiss or Balloons.
3. choice.submit — private choices are stored server-side and are never broadcast to the other player before reveal.
4. choice.reveal — server reveals both choices together only after both are received or the choice deadline expires.
5. round.result — server computes outcome and awards points exactly once. A missing/expired choice gives no reward and no penalty.
6. level.changed — server sends the new level and unlocked reward after the authoritative score update.

For Cards of Destiny, the server accepts one choice per selected player, waits up to the configured 8-second window, then reveals both together. A match awards +10 to each; a mismatch or timeout awards 0.

For Kiss, each player submits a private yes/no consent. The server triggers the kiss animation and +10 to each only when both explicitly accept before timeout. Any refusal, missing response or timeout means no kiss and no penalty. Consent is round-specific and is never inferred from a previous acceptance.

For Balloons, the server starts one shared 3-second round and validates each tap against that round's active window and rate limits. It compares accepted tap counts and awards +5 only to the winner; a tie or invalid/expired round awards no points. The client cannot submit a final count.

### Fair selection and scoring
- Selection uses server-side cryptographically secure randomness over eligible member IDs. The recent-selection fairness adjustment is applied on the server: a player selected in a round has 90% lower selection probability for the next two rounds, then returns to normal weight.
- The server records selection inputs, round ID and outcome for audit/debugging without exposing private choices.
- The server applies the agreed point table and active room bottle multiplier to eligible game awards only. Joining/staying does not create repeatable farming; any +1 participation award is limited to one validated completed round per player.
- Score changes are append-only ledger events with unique award IDs. A client cannot set or overwrite its score.

### Paid actions and gifts
- NAVICOIN purchases and spending use a server-side ledger and verified payment-provider receipts. Never trust a client balance or a client claim that a payment succeeded.
- A gift debit and gift delivery are one atomic/idempotent operation. If delivery fails, the transaction is reconciled or refunded; it must not charge twice.
- Gift decorations are room-session objects attached to the recipient avatar, stack compactly, and are cleared when that recipient leaves the room. They do not become permanent profile inventory under the current product decision.
- Bottle upgrades are purchased/activated server-side; the server publishes the shared multiplier and expiry to every room member.

### Minimum realtime events
- Client requests: room.create, room.join, room.leave, room.list, round.start, challenge.select, choice.submit, balloon.tap, gift.send, bottle.activate.
- Server broadcasts: room.snapshot, room.member.joined, room.member.left, room.host.changed, round.selected, challenge.started, choice.waiting, choice.reveal, round.result, score.updated, level.changed, gift.delivered, bottle.updated.
- Private events such as a player's own submitted choice or consent must be sent only to that player. Public room broadcasts must not contain private choice data.

### Security, moderation and operational safeguards
- Enforce authorization and room access on every request; validate payloads and rate-limit joins, messages, taps, gifts and game actions.
- Use TLS in transit, secure token storage on device, short-lived access tokens with refresh/revocation, and server-side secrets only.
- Add block, report, mute, kick/ban and moderator audit trails before opening public rooms broadly.
- Apply age verification and regional compliance checks before granting access to the 18+ service or enabling purchases.
- Log round IDs, state transitions and ledger references, but never log passwords, access tokens, payment credentials or private message bodies in ordinary operational logs.
- Define reconnect, service outage, payment reversal, abuse escalation, data retention and account deletion procedures before launch.

### Acceptance tests before multiplayer launch
- Two separate authenticated devices can join the same room and receive consistent room snapshots.
- Simultaneous joins at the last available seat never exceed capacity.
- A player's card or kiss choice is invisible to the opponent until the reveal/result event.
- A refusal or timeout never triggers a kiss or point award.
- Replayed requests cannot duplicate score awards, gifts or NAVICOIN debits.
- A host disconnect does not destroy an occupied room; an empty inactive room is eventually cleaned up.
- A client modified to send fake points, balances, timers, player IDs or outcomes cannot change server state.
