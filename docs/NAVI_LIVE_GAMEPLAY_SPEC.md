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
