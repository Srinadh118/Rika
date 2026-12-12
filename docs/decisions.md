# Architecture decisions

## Shared API for web and mobile

Both applications connect to one versioned Express API. API route modules are organized by feature, and clients use the same response envelope and user representation. This keeps authorization and application rules on the server rather than duplicating them in clients.

## Separate refresh-token transport

The web app uses an HttpOnly cookie so JavaScript cannot read its long-lived credential. React Native uses SecureStore because browser cookies are not a reliable native token store. Both clients share the same login, refresh, logout, and protected-resource contract, with the `client` field selecting transport behavior.

## Feature modules

Server code is grouped by feature (`features/auth`) with infrastructure/configuration and middleware separated. Client auth state and API calls are isolated in each app's `src/auth` module. Daily activity features should follow the same modular pattern when requirements are defined.
