# Daily Tracker

A single repository for the Daily Tracker web app, mobile app, and shared API.

## Applications

- `express-server/` — Express REST API with MongoDB persistence and shared authentication.
- `react-web-app/` — React web client (Vite).
- `react-native-app/` — React Native app (Expo).
- `docs/` — setup, API, and authentication documentation.

## Getting started

See [`docs/index.md`](docs/index.md) for local setup and [`docs/api.md`](docs/api.md) for the shared API contract. The API requires a MongoDB instance configured through `express-server/.env`; the server does not start without a database connection.
