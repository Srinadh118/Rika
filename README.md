# Rika - Daily Tracker

A single repository for the Daily Tracker web app, mobile app, and shared API.

## Applications

- `express-server/` — Express REST API with MongoDB persistence and shared authentication.
- `react-web-app/` — React web client (Vite).
- `react-native-app/` — React Native app (Expo).
- `docs/` — setup, API, and authentication documentation.

## Getting started

See [`docs/index.md`](docs/index.md) for local setup and [`docs/api.md`](docs/api.md) for the shared API contract. The API requires MongoDB configured through `express-server/.env`; copy `.env.example` and set the JWT secret before starting it. Run `npm run test:smoke` in `express-server/` to exercise the API against the configured database. The React app currently includes onboarding, the daily question flow, tracker management, and week history.
