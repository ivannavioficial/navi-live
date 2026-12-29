# NAVI Live — Supabase setup (first backend)

## Decision

Use Supabase for the first backend because NAVI Live is an Expo / React Native app and needs PostgreSQL, authentication, Row Level Security (RLS), and realtime updates. Keep the Supabase project in the Europe region to reduce latency and keep the first production data region in the EU. Region is selected at project creation and cannot be changed later.

Official guides:
- Expo integration: https://docs.expo.dev/guides/using-supabase/
- Expo + Supabase quickstart: https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native
- Realtime Postgres changes: https://supabase.com/docs/guides/realtime/postgres-changes
- Production security checklist: https://supabase.com/docs/guides/security/production-checklist

## What is prepared in this repository

Apply `supabase/migrations/202612280001_navi_live_foundation.sql` in the Supabase SQL Editor. It creates:
- profiles, dynamic public/private room records and room membership;
- game-round records and private choices;
- an append-only score ledger;
- room-session gift records;
- RLS policies that keep private choices private and prevent direct client writes to game state;
- authenticated RPCs to create rooms, join public rooms and leave rooms with host transfer.

The migration does not enable public access to private rooms, payment processing, age verification, or a full game engine. Private-room invitation tokens, round resolution, server-authoritative scoring, NAVICOIN ledger and payment webhooks must be implemented in trusted Edge Functions / database functions before release.

After the foundation migration, also apply `supabase/migrations/202612290001_navi_live_online_helpers.sql`. It creates a profile automatically for new signups, adds the authenticated `list_public_rooms` RPC with occupancy counts, and adds room tables to the Supabase Realtime publication when available. Do not publish `private_choices`.

## Create the Supabase project

1. Open https://supabase.com/dashboard and sign in or create an account.
2. Create a new project named `navi-live`.
3. Choose a Europe region (prefer the closest available EU region). This choice is permanent for the project.
4. Set a unique database password and store it in a password manager. Never paste it into ChatGPT, GitHub, source files or the app.
5. Wait for the database to finish provisioning.
6. Open SQL Editor, paste the complete migration file above and run it.
7. In Database → Publications / Realtime, enable only the room tables needed for public room snapshots (rooms, room_members, game_rounds, room_gifts). Do not publish private_choices. Use authorized private Broadcast channels for private game choices and consent events.
8. Check that RLS is enabled on every exposed table and test access using two separate authenticated test accounts.

## Connect Expo (manual path)

The EAS Supabase integration may be unavailable for some Expo account permissions. The app now has a React Native Supabase client in `lib/supabase.js`, using AsyncStorage for persistent authentication. Dependencies are listed in `package.json`.

1. In Codespaces, switch to `navi-destiny-foundation` and install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` to this project's URL and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its publishable key.
3. `.env` is ignored by Git. Never commit it.
4. Restart Expo after changing `.env` so the public environment variables are loaded.
5. The app imports `lib/naviBackend.js` for Supabase sign-in/sign-up, public room listing, room creation/join/leave, member snapshots and realtime room refreshes. Restart Expo after pulling these changes.

Only the Supabase project URL and publishable key may be exposed to the app. Never put a database password, service-role key, secret key or payment secret in the app, EAS public variables, or Git.

## Important implementation boundary

Authentication and public room lifecycle are now wired to Supabase on `navi-destiny-foundation`, after both SQL migrations are applied. The NAVI DESTINY rounds, private choices, consent, scoring, gifts, chat, wallet and music are still local/demo or not implemented. Do not award real points or spend NAVICOIN from client state.

Before public launch, add server-side round selection/reveal/result functions, consent timeouts, balloon tap validation, fairness weighting, points ledger writes, NAVICOIN purchases/debits, gift delivery, moderation, 18+ age assurance, privacy/legal flows, backups and load/security tests.
