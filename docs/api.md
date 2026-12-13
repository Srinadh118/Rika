# Shared API contract

Base path: `/api/v1`. The Express server is the backend-for-frontend boundary shared by React web and React Native. Both clients use the same resource and response contracts; authentication refresh-token transport is client-specific.

## Response envelope

Successful JSON responses use `{ "data": ... }`. Errors use `{ "error": { "code": "...", "message": "..." } }`. Logout returns `204 No Content`. Protected endpoints require `Authorization: Bearer <accessToken>`.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | No | API and database-ready health check |
| POST | `/auth/register` | No | Create an account and session |
| POST | `/auth/login` | No | Start a session |
| POST | `/auth/refresh` | Refresh credential | Rotate the refresh credential |
| POST | `/auth/logout` | No | Revoke refresh credential |
| GET | `/auth/me` | Bearer | Return the current user |
| GET | `/profile` | Bearer | Return profile and onboarding status |
| POST | `/profile/setup` | Bearer | Save onboarding preferences and initial trackers |
| PATCH | `/profile` | Bearer | Update timezone, week start, or routine preferences |
| GET | `/trackers` | Bearer | List active trackers |
| POST | `/trackers` | Bearer | Add a tracker |
| PATCH | `/trackers/:trackerId` | Bearer | Edit tracker definition |
| DELETE | `/trackers/:trackerId` | Bearer | Retire a tracker without deleting history |
| GET | `/days/today` | Bearer | Get today's single next question and day record |
| GET | `/days/:date` | Bearer | Read a date (`YYYY-MM-DD`) |
| POST | `/days/:date/slots/:trackerId/acknowledge` | Bearer | Acknowledge that the prompt was understood; does not complete it |
| POST | `/days/:date/slots/:trackerId/entries` | Bearer | Log an actual answer |
| POST | `/days/:date/slots/:trackerId/skip` | Bearer | Record a typed skip reason |
| POST | `/days/:date/slots/:trackerId/review` | Bearer | Resolve a multi-device overlap as same or separate events |
| POST | `/days/:date/notes` | Bearer | Save an unplanned win or remark |
| GET | `/weeks/current` | Bearer | Read the current week |
| GET | `/weeks/:weekStart` | Bearer | Read a week beginning on the user's configured weekday |

## Onboarding and trackers

`POST /profile/setup` accepts a profile and initial tracker list:

```json
{
  "timezone": "America/Los_Angeles",
  "weekStartsOn": 1,
  "routine": { "wakeTime": "07:00", "sleepTime": "23:00", "workStart": "09:00", "workEnd": "17:00", "freeTime": "Evenings", "existingHobbies": "Reading" },
  "trackers": [{ "name": "Wake time", "type": "time" }, { "name": "Strength training", "type": "toggle" }]
}
```

Tracker `type` belongs to the definition: `toggle`, `numeric`, `time`, or `note`. Optional `daysOfWeek` uses `0` for Sunday through `6` for Saturday and defaults to every day. Trackers are retired, not hard-deleted, so past records remain readable.

## Daily records

`GET /days/today` returns `{ data: { day } }`. `day.question` is at most one next prompt. Acknowledgment moves a slot from `unseen` to `acknowledged`; only an entry or explicit skip resolves it. A missing record is unlogged, not a failure. Time entries use the user's entered `HH:mm` value; `loggedAt` is server bookkeeping time.

Example entry bodies:

```json
{ "value": "07:10", "deviceId": "web" }
{ "value": true, "deviceId": "web" }
{ "value": 2.5, "deviceId": "web" }
{ "value": "A note worth keeping", "deviceId": "web" }
```

Skip reasons are `sick`, `busy`, `away`, or `no_reason`. Notes are stored separately from planned tracker entries. Writes are allowed only for today and earlier dates in the current configured week; closed weeks are read-only. Backfill does not have a time cutoff within the current week.

If multiple devices submit entries to the same slot, the API retains all submitted entries and marks the slot as needing review. `review` accepts `{ "resolution": "same_event" }` or `{ "resolution": "separate_events" }`; it records the user's decision without discarding original device submissions.

## Week reads and computed behavior

Week reads return seven chronologically ordered day summaries, including empty days. Empty states are descriptive and neutral. The API does not expose a daily adherence score. AI-generated weekly reads, consistency scoring, local offline queueing/sync, notification delivery, and the companion's learned timing/appetite rules are not implemented yet; do not substitute guessed scores or product behavior for them.

## Client integration

Both clients should treat the API as the source of truth and use the same endpoints. The web client sends the refresh cookie with credentials; mobile sends its SecureStore refresh token in the request body and stores each rotated token. Keep future API additions client-neutral unless a documented BFF requirement calls for otherwise.
