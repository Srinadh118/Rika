# Rika — Daily Tracker documentation

Rika is a quiet daily companion for building consistency and capability—not a task manager, streak game, or notification machine. [`Rika Product Notes.md`](../Rika%20Product%20Notes.md) is the product source of truth. Preserve its locked decisions, and do not invent product behavior beyond them.

## Repository architecture

- `react-web-app/` — React web client.
- `react-native-app/` — Expo-based React Native client.
- `express-server/` — shared Express API and MongoDB persistence.
- `docs/` — project and API documentation, structured for later publication.

## Local setup

### Requirements

- Node.js 20 or newer and npm.
- MongoDB running locally or a reachable MongoDB URI.

### Start the API

1. In `express-server/`, copy `.env.example` to `.env`.
2. Set `MONGODB_URI` and replace `JWT_ACCESS_SECRET` with a random secret of at least 32 characters.
3. Run `npm install`, then `npm run dev`.
4. The server connects to MongoDB before listening. Check `GET http://localhost:4000/api/v1/health` once it starts.

### Start the web client

1. In `react-web-app/`, copy `.env.example` to `.env`.
2. Run `npm install`, then `npm run dev`.
3. The default API URL is `http://localhost:4000/api/v1`.

### Start the mobile client

1. In `react-native-app/`, copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to an address reachable by your device. Android emulators commonly use `http://10.0.2.2:4000/api/v1`; a physical device needs the development machine's LAN address.
2. Run `npm install`, then `npm start`.

## Current vertical slice

- Shared registration/login/logout and protected API routes.
- Consented onboarding for routine details and tracker definitions.
- A single-question daily screen with separate acknowledgment, actual logging, and typed skip actions.
- Current-week read and backfill, neutral empty days, unplanned notes, and preserved multi-device collisions for user review.
- Retired trackers keep their historical day snapshots.

See the [UI/UX handoff](ui-ux-handoff.md), [API contract](api.md), [authentication and security](authentication.md), and [architecture decisions](decisions.md). AI-generated weekly language/scoring, notification delivery, learned timing, and a full offline queue/sync remain future work; the product notes remain authoritative for those features.
