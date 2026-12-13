# Authentication and security

## Session lifecycle

1. A client registers or logs in with an email, password, and `client` identifier (`web` or `mobile`).
2. The server stores a bcrypt password hash and creates a random opaque refresh token. Only its SHA-256 hash is persisted in MongoDB.
3. The API returns a short-lived signed JWT access token. Protected routes validate it using bearer authentication.
4. When access expires, the client exchanges the refresh token. The old refresh token is revoked and a replacement is issued.
5. Logout revokes the refresh token. Access tokens are stateless and remain usable until expiry; clients discard them immediately.

## Client storage and transport

- **Web:** refresh token is an `HttpOnly` cookie scoped to `/api/v1/auth`; requests use credentials. It is `SameSite=Strict` locally and `SameSite=None; Secure; Partitioned` in production to support the separate Vercel web/API sites. Production web auth POSTs are restricted to the configured CORS origins. Access token is held in React memory, not local storage.
- **Mobile:** refresh token is persisted with Expo SecureStore; it must not be moved to ordinary AsyncStorage or logs. The access token stays in memory.
- **Both:** send the access token in the `Authorization: Bearer` header for protected requests.

## Current server safeguards

- bcrypt password hashing with 12 rounds.
- Access tokens are signed with an environment-provided secret, issuer/audience checks, and a short default lifetime.
- Random, hashed, expiring refresh tokens with one-time rotation and server-side revocation.
- Helmet security headers, explicit web-origin CORS with credentials, origin checks on cookie-based web auth POSTs, JSON body-size limit, and rate limiting on login/register.
- Passwords have a 10-character minimum and 128-character maximum.

## Deployment checklist

- Set a high-entropy `JWT_ACCESS_SECRET` (at least 32 characters), unique per environment, and protect it as a secret.
- Use a managed/secured MongoDB deployment with authentication, network restrictions, and backups.
- Serve clients and API over HTTPS. Add any custom deployed web origins to `WEB_ORIGIN` as a comma-separated list of exact origins (scheme and host, no path). Do not use `*` with credentialed requests. Production uses `SameSite=None; Secure; Partitioned` for refresh cookies, with web auth POSTs restricted by the same origin allowlist.
- Configure refresh-token lifecycle, rate limits, logging, monitoring, and account recovery for the deployment threat model.
- Do not log passwords, access tokens, refresh tokens, or cookies.
