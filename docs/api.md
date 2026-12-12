# API contract

Base path: `/api/v1`. Both clients use the same versioned REST API and response envelope.

## Response shape

Success responses return `{ "data": ... }`. Errors return `{ "error": { "code": "...", "message": "..." } }`. Logout returns `204 No Content`.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | No | API process health check (does not independently verify MongoDB readiness) |
| POST | `/auth/register` | No | Create account and issue a session |
| POST | `/auth/login` | No | Authenticate and issue a session |
| POST | `/auth/refresh` | No | Rotate refresh token and issue a new access token |
| POST | `/auth/logout` | No | Revoke refresh token and clear web cookie |
| GET | `/auth/me` | Bearer access token | Return current user |

### Register and login

Request body for both endpoints:

```json
{ "email": "person@example.com", "password": "at-least-10-chars", "client": "web" }
```

Set `client` to `web` or `mobile`. The response contains `data.accessToken` and `data.user`. Web receives refresh token as the `refreshToken` HttpOnly cookie; mobile also receives `data.refreshToken` and must store it in OS-protected secure storage.

### Refresh

Web sends `{ "client": "web" }` with credentials enabled so the refresh cookie is included; the API rotates the cookie. Mobile sends `{ "client": "mobile", "refreshToken": "..." }` and replaces its stored refresh token with the one in `data.refreshToken`. A refresh token can only be used once.

### Logout

Web sends `{ "client": "web" }` with credentials enabled. Mobile sends `{ "client": "mobile", "refreshToken": "..." }`. The API revokes the refresh token. Existing access tokens remain valid until their short expiry; clients should discard them immediately on logout.

### Protected request

Include `Authorization: Bearer <accessToken>`. A missing, invalid, or expired access token returns `401` with `UNAUTHENTICATED`.

## BFF/client integration

The Express API is the shared backend-for-frontend boundary for both clients. Keep route semantics and core response contracts stable across clients. Client-specific auth transport is limited to refresh-token delivery (cookie for web, response body for mobile); application data endpoints should return consistent resources to both clients unless a documented BFF use case requires a tailored representation.
