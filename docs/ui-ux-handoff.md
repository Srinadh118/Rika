# Daily Tracker UI/UX handoff

## Product experience

Rika is intended to feel like a **quiet daily companion**, not a task manager or a habit scoreboard. The product notes put the user's own record at the center: the app asks one thing at a time, accepts a real answer or a skip, and leaves empty days factual and unpunished.

Core product rules:

- A day begins with one question, not a dashboard.
- **“I got it” means “I understand,” not “I did it.”** Only a logged answer resolves a slot.
- A missed item is recorded as **unlogged**, not skipped or failed.
- Skips use factual reason tags: Sick, Busy, Away, or No reason.
- No daily adherence counters, streak pressure, scheduled praise, red missed-day states, or guilt copy.
- Notes provide a place for unplanned things without turning the day into a checklist.

`Rika Product Notes.md` is the product source of truth.

## End-to-end user flow

```mermaid
flowchart TD
    A[Open web app or mobile app] --> B{Authenticated?}
    B -- No --> C[Log in or create account]
    B -- Yes --> D[Load profile]
    C --> D
    D --> E{Setup complete?}
    E -- No --> F[Set routine and choose trackers]
    E -- Yes --> G[Open today's question]
    F --> G
    G --> H[Answer, acknowledge, skip, or leave open]
    H --> I[Review today's line or add a note]
    I --> J[Read the week]
    I --> K[Manage trackers]
    J --> G
    K --> G
```

The web and mobile clients share the Express API and the same core tracker/day concepts. Their navigation and platform presentation differ.

## Web app

### Entry and authentication

- The React app opens at `/login`; there is **no separate marketing/home page** in the React client.
- The login card toggles between **Log in** and **Create account**.
- Email and password are required; registration requires at least 10 password characters.
- A successful login or registration routes to `/app`.
- An unknown account or incorrect password returns the same message: **“Invalid email or password.”**
- The React auth provider attempts a refresh on app load. The access token stays in memory; refresh uses an HTTP-only cookie.
- The account can be logged out from the fixed **Log out** control.

### First-time setup

If the profile is not set up, `/app` shows the setup form instead of the day screen. It collects:

1. **Routine:** wake time, sleep time, work start/end, free time, and existing hobbies.
2. **Trackers:** starts with Wake time and Sleep time; the user can add/remove trackers and choose a type: Time, Activity, Number, or Note.
3. **Week start:** defaults to Monday but can be changed.

Submitting setup stores the user's timezone, week start, routine, and tracker definitions, then loads the day flow.

### Day screen

The daily screen is the primary interaction:

- It shows the date and, when the API has an unseen slot, a prompt and one appropriate input.
- Tracker type determines the answer control: time input, number input, note field, or a toggle-style **Done** action.
- **I got it** acknowledges an unseen prompt without resolving it.
- **Skip for today** opens the typed reason choices.
- **Review today's line** expands the tracker list and its states.
- A multi-device collision is shown with both records preserved; the user can mark them as the same event or separate events.
- A **Something unplanned?** note affordance lets the user save a note.

An empty current day uses quiet, factual copy (“Nothing else to ask right now”); an empty historical day says “No entries.” There is no adherence count or streak on this screen.

### Week and trackers

- **This week** displays daily record rows, including a plain **No entries** state. It has previous/current-week controls.
- Days in the current week up to today can be opened for review/backfill; future days are marked **Ahead**, while older weeks are read-only.
- **Trackers** lists active trackers, lets the user add a tracker by name and type, and lets the user retire one. Retired tracker history is retained.

### Web routes

- `/login`
- `/app` — today or setup
- `/app/day/:date` — a date's record
- `/app/week`
- `/app/trackers`

The Express server also serves a **separate technical welcome page** at its own `/`, with links to project docs, the API reference, the live web app, and the health endpoint. It is not the React app's entry screen.

## React Native app

The mobile app has the same functional areas but uses native presentation and a compact in-app navigation model:

- On launch, auth checks the refresh token stored with **Expo SecureStore**.
- Signed-out users see the login/create-account screen.
- Signed-in users load their profile; incomplete profiles see setup, while complete profiles enter the main app.
- The main screen has **Day**, **This week**, and **Trackers** navigation.
- The day flow supports answering, acknowledgement, typed skips, notes, line review, collision review, and current-week backfill.
- Week rows can open eligible days. Tracker management supports add and retire.

The native app uses its own screen state rather than React Router. It also keeps refresh-token transport appropriate for mobile: SecureStore for refresh credentials and in-memory access tokens.

## Visual direction

The chosen art direction is a **Pixel Art + Neo-Brutalism dominant mix**, with **Conceptual Sketch + Memphis as supporting accents**.

- **Base:** warm off-white and a subtle grid, bold near-black typography, lavender and rose, with brighter accent blocks.
- **Pixel Art:** pixel-style labels and grid motifs; crisp, block-like marks rather than soft gradients.
- **Neo-Brutalism:** visible outlines, high-contrast type, purposeful asymmetry, offset block shadows, and tactile button states.
- **Conceptual Sketch:** limited hand-drawn/dashed treatment for secondary details such as conflict review.
- **Memphis:** restrained geometric color accents and shapes, not decoration that competes with the question.

The visual foundation is in `react-web-app/src/styles.css`; native styles are in `react-native-app/src/screens/HomeScreen.tsx` and `react-native-app/src/screens/AuthScreen.tsx`. The web uses web fonts and has more explicit pixel-grid treatment. Mobile uses native/system typography and simpler block/palette cues, so the two clients share the direction but are not pixel-identical.

## Current behavior vs. product intent

The core logging and account flows are implemented, but some of the more adaptive “companion” behavior remains future work:

- The current API serves the first eligible unseen tracker as the day's question; it does **not** yet implement learned timing, appetite decay, AI phrasing, or adaptive prompts.
- There is no daily notification/nudge system.
- The week page is a chronological day-by-day record, not the product notes' desired one-sentence weekly insight with adherence language.
- Automatic habit retirement, long-term memory, and guided evening catch-up are not implemented.
- The web day page currently includes visible navigation and an unplanned-note affordance throughout the day. The product notes call for a more single-question-first screen and a note affordance tied to evening catch-up; these are UX alignment opportunities.
- Tracker UI exposes type and retirement, but not scheduling/window configuration.
- Mobile date controls can navigate beyond the current editable week even though the server rejects edits to older dates; this needs a read-only state or tighter navigation boundary for consistent feedback.

## Production authentication note

The deployed web and API use different Vercel origins. Production refresh cookies are HTTP-only, `SameSite=None; Secure; Partitioned`; web auth POSTs are restricted to approved origins. API requests establish or reuse a MongoDB connection before reaching routes, which is important in the Vercel function runtime.

## Related files

- Product direction: `Rika Product Notes.md`
- Web route/auth shell: `react-web-app/src/App.tsx`, `react-web-app/src/auth/`
- Web experience: `react-web-app/src/features/day/DayPage.tsx`, `react-web-app/src/features/setup/SetupWizard.tsx`, `react-web-app/src/features/week/WeekPage.tsx`, `react-web-app/src/features/trackers/TrackersPage.tsx`
- Mobile shell/auth: `react-native-app/App.tsx`, `react-native-app/src/auth/`
- Mobile experience: `react-native-app/src/screens/AuthScreen.tsx`, `react-native-app/src/screens/HomeScreen.tsx`
- Shared API: `express-server/src/routes/`, `express-server/src/features/`
