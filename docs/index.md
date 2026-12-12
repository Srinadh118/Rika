# Daily Tracker documentation

Daily Tracker is a multi-client app for recording daily activities and checking consistency. Product-specific activity and scoring behavior will be documented when defined.

## Repository architecture

- `react-web-app/` — React web client.
- `react-native-app/` — Expo-based React Native client.
- `express-server/` — Express API shared by both clients.
- `docs/` — project documentation, intended to be publishable as a documentation site later.

## Local setup

### Requirements

- Node.js 20 or newer.
- npm.
- MongoDB installed and running locally, or a MongoDB connection URI. MongoDB is not bundled and has not been tested as part of this setup.

### Start the API

1. In `express-server/`, copy `.env.example` to `.env`.
2. Set `MONGODB_URI` and replace `JWT_ACCESS_SECRET` with a random secret of at least 32 characters.
3. Run `npm install`, then `npm run dev`.
4. Check `GET http://localhost:4000/api/v1/health` after the API starts.

### Start the web client

1. In `react-web-app/`, copy `.env.example` to `.env`.
2. Run `npm install`, then `npm run dev`.
3. The default API URL is `http://localhost:4000/api/v1`.

### Start the mobile client

1. In `react-native-app/`, copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to an address reachable by your device. Android emulators commonly use `http://10.0.2.2:4000/api/v1`; a physical device needs the development machine's LAN address.
2. Run `npm install`, then `npm start`.

## Authentication overview

The API issues short-lived JWT access tokens and rotates opaque refresh tokens. The web client receives its refresh token in an `HttpOnly`, `SameSite=Strict` cookie and keeps the access token in memory. The mobile client receives the refresh token in the JSON response and stores it with Expo SecureStore. Both clients send bearer access tokens to protected API routes. See [Authentication and security](authentication.md) and the [API contract](api.md).

## Important

The app currently contains authentication scaffolding and a placeholder signed-in screen. Daily activity records, consistency validation/scoring, account recovery, and production deployment are not implemented yet. Do not use this starter for production before reviewing deployment settings, secrets, HTTPS, operational monitoring, backup policy, and security requirements.
