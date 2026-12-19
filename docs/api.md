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

Trackers have a `category` (`routine`, `habit`, `task`, `activity`, or `event`) and a `fields` array describing their captured values. Each field is `{ "key": "started_at", "label": "Started at", "type": "time", "required": true }`; supported field types are `toggle`, `numeric`, `time`, and `note` (`text` is accepted as an alias for `note`). Field keys must be unique, use lowercase letters/numbers/underscores, and each tracker supports 1–12 fields. Categories describe what the tracker is; field types describe what it records. Optional `daysOfWeek` uses `0` for Sunday through `6` for Saturday and defaults to every day. Trackers are retired, not hard-deleted, so past records remain readable.

For compatibility, legacy `{ "name": "Wake time", "type": "time" }` definitions are accepted and normalized to a required `value` field; responses may also include the derived legacy `type` when exactly one field exists. For multi-field definitions, `type` is `null`/omitted. Existing stored trackers and day slots with only `type` are read as a single `value` field.

## Daily records

`GET /days/today` returns `{ data: { day } }`. `day.question` is at most one next prompt. Acknowledgment moves a slot from `unseen` to `acknowledged`; only an entry or explicit skip resolves it. A missing record is unlogged, not a failure. Time entries use the user's entered `HH:mm` value; `loggedAt` is server bookkeeping time.

Entry values use the keys and value types defined by the day's slot snapshot. For a single legacy field keyed as `value`, scalar input remains supported. New dynamic entries use an object:

```json
{ "value": { "started_at": "08:15", "energy": 7, "note": "Felt ready" }, "deviceId": "web" }
```

Toggle values are booleans, numeric values must be finite numbers, time values use 24-hour `HH:mm`, and note values are strings up to 2000 characters. For non-task trackers, every required field must be present and valid before an entry resolves the slot. Task-category fields are checklist items: partial field objects are accepted, updates from the same device merge into its current task state, and the slot remains acknowledged until every required item is complete. Day slots snapshot category and fields when generated, and `day.question` includes the same definitions so clients can render matching controls.

Skip reasons are `sick`, `busy`, `away`, or `no_reason`. Notes are stored separately from planned tracker entries. Writes are allowed only for today and earlier dates in the current configured week; closed weeks are read-only. Backfill does not have a time cutoff within the current week.

If multiple devices submit entries to the same slot, the API retains all submitted entries and marks the slot as needing review. `review` accepts `{ "resolution": "same_event" }` or `{ "resolution": "separate_events" }`; it records the user's decision without discarding original device submissions.

## Week reads and computed behavior

Week reads return seven chronologically ordered day summaries, including empty days. Empty states are descriptive and neutral. The API does not expose a daily adherence score. AI-generated weekly reads, consistency scoring, local offline queueing/sync, notification delivery, and the companion's learned timing/appetite rules are not implemented yet; do not substitute guessed scores or product behavior for them.

## Client integration

Both clients should treat the API as the source of truth and use the same endpoints. The web client sends the refresh cookie with credentials; mobile sends its SecureStore refresh token in the request body and stores each rotated token. Keep future API additions client-neutral unless a documented BFF requirement calls for otherwise.
