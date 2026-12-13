# Architecture decisions

## Product authority and interaction

`Rika Product Notes.md` is the product source of truth. The app opens to one next question, not a dashboard. Acknowledgment means the prompt was understood; it does not mean the activity was completed. Only an actual value or an explicit typed skip resolves a slot. Empty days remain neutral, and adherence is never shown on the daily screen.

## Shared API and source of truth

Both clients connect to one versioned Express API. MongoDB owns accounts, tracker definitions, and day records. API route modules are grouped by feature and use a shared `{ data }` / `{ error }` envelope. Client-only rule selection and offline work must not become competing server sources of truth.

## Tracker and day snapshots

A tracker's type lives on its definition (`toggle`, `numeric`, `time`, or `note`); a day slot copies the tracker identity, label, and type so retired or later-edited trackers do not rewrite history. Streaks and consistency scores are not stored. The initial vertical slice stores slot answers and typed skips but does not invent AI-derived weekly scores.

## Multi-device submissions

Two-device submissions are retained rather than silently overwritten. The API records the user's same-event/separate-events review decision while preserving original submissions for auditability; automatic AI reconciliation is not part of this slice.

## Authentication transports

The web app uses an HttpOnly refresh cookie and keeps short-lived access tokens in memory. React Native receives a refresh token for OS secure storage. Both clients use the same auth lifecycle and protected-resource contracts.

## Visual direction

Follow the product notes: warm off-white, lavender and rose accents, generous whitespace, bold typographic contrast, and no dark launch backgrounds. Product art direction supersedes generic palette defaults.
