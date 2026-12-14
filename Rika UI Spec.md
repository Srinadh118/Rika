# Rika — UI / UX Spec (First Pass)

Handoff spec for the rebuild. Build the app once, from this document — not incrementally.
Companion to `Rika Product Notes.md`, which holds the behavioural rules. This file holds the screens.

---

## 0. Global rules

- **Accent colour = the logo colour.** Everything that is "accent" in this document means exactly the logo's colour. No second accent, no invented palette.
- **Background = a white grid.** The grid is the app's texture, always present, and it changes colour with the surface beneath it (white on neutral, accent on accent, orange on home).
- **No modals, no sheets, no overlays** for content. Screens replace each other. The only thing that floats is the FAB and the top bar.
- **Full-screen surfaces, not floating cards.** Onboarding, auth and splash each own the entire screen.
- **One thing per screen.** Never stack two ideas.
- **Type and spacing must create hierarchy** — a headline, a body, a muted line. Nothing should be the same weight as everything else.
- Mobile-first; the desktop layout is the adaptation, not the default.

---

## 1. Splash / launch

1. White grid background. Logo alone, centred. Nothing else — no text, no spinner, no version.
2. The **"r" disappears from the logo**, leaving the empty logo box.
3. That box **expands in accent colour until it fills the screen**.
4. As it fills, the white grid becomes the **accent-coloured grid**. Same grid, new ground.
5. Hold on the accent grid, then move on. This transition is the app's identity — it must be smooth and frame-accurate, and it must not be skippable-looking (no loading text ever appears during it).

---

## 2. Login / create account

- Appears on the accent grid, directly after the expansion.
- A login / signup box — the only element on screen.
- Prompts to log in or create an account. Two paths, clearly separated.
- This is the only place a form is acceptable. Keep it to the minimum fields.

---

## 3. Onboarding

- **Screen-by-screen.** One question per screen. Occupies the full screen with the **accent background**.
- **Progress bar along the top**, thin, filling as the user advances.
- Each screen has a **Next** at the bottom, and where stated a **Skip**.

### 3a. Wake and sleep time
- Ask usual wake-up time, and usual sleep time.
- **Skip** at the bottom.

### 3b. What do you want to track?
- Question: *"What do you want to track?"*
- Subtext beneath: wake/sleep times are already tracked.
- A **modern styled dropdown** with options: **Routine**, **Hobby**, **New Habit**.
- **After a selection**, an empty text box appears below the dropdown, placeholder `e.g. workouts`, with an **Add more** button beneath it.
- Added items **stack on the left**, below the button, as **square cards the same height as the text box**.
- Each card carries an **emoji** — supplied by the user or auto-assigned by the AI.
- The stack is **3D z-stacked**: each card behind the previous, stepping slightly to the right so the card behind is visible.
- Same interaction for all three options — Routine, Hobby, New Habit.

### 3c. How it works
- Do **not** dump all the information at once.
- **Screen-by-screen guide, one idea per screen**, e.g.:
  - "This is how the companion asks you a question each day."
  - "This is how your week is tracked."
  - and so on.
- Each guide screen shows, it does not explain in paragraphs.

---

## 4. Home screen

- **Different grid ground from the accent** — a bright or dark orange grid, not the accent colour.
- The home screen is the week.

### 4a. Desktop / non-mobile
- Shows a **table**, modelled on the physical weekly tracking sheet but adapted.
- Header columns: **Day · Wake time · Sleep time · Routines (added by the user) · Hobbies (added by the user) · Remarks · Notes/Todo**.
- It reads empty on day one. That is correct and expected.
- **Panning and zooming**, on both desktop and mobile.
- Clicking **anywhere on a row** (one day) opens that day as a **2-column table**:
  - Column 1 = the big table's header names.
  - Column 2 = their values.
  - The big table **simply disappears** — no modal, no sheet, no backdrop.
  - The 2-column table is **seamlessly editable in place**. No edit mode, no save button.
  - While the 2-column view is showing, the **week-table toggle sits at the bottom-right** — it is the way back to the big table, on every screen size, not only mobile.

### 4b. Mobile
- Home defaults to the **2-column day table** (today).
- A button at the **bottom-right** toggles the big week table.
- The week table on mobile keeps pan and zoom.

---

## 5. Top bar

- **Logo on the right.**
- **Navigation on the left** — used by mobile too.
- Tapping the **logo opens the user profile and settings**.

---

## 6. Bottom navigation (island view)

- A **floating island** at the bottom of the screen — a detached pill, not a full-width bar. It floats over content and clears the safe area.
- Three options: **Home · Week · Trackers**.
- Icon plus short label, active item marked by accent fill, inactive muted.
- Home = the day view. Week = the big week table. Trackers = the user's routines, hobbies and habits.
- The island is present on the home and week surfaces. The splash, auth, and onboarding screens have **no** bottom navigation.

---

## 7. What went wrong in the previous build (do not repeat)

---

## 6. What went wrong in the previous build (do not repeat)

Judged against the screenshots and the build's own handoff notes:

- A card floating in a large empty grid field, with tiny text in the corners — reads as a mockup, not an app.
- Setup was a long scrolling form with native time pickers, a select and two textareas — a form, when the product is a companion.
- The empty state ("Nothing else to ask right now") was a dead end; it is the most-seen screen in the app.
- No visual hierarchy — every element got the same outline, shadow and label treatment.
- Decorative elements (pink square in the card corner) carried no meaning.
- Primary actions ("I got it", "Skip for today") were plain text links, visually weaker than the decoration.

---

## 8. Still to come from Kakashi

Further flow (stated, not yet given). Add below when received.

---

## 9. Instructions to the building agent

**Build exactly what is in this document. Nothing else.**

- **Do not invent screens.** If a screen is not described here — settings, profile detail, trackers screen, empty states, success states, error states, paywalls, anything — build a plain placeholder that says so, or leave it out entirely. Do not design it, do not "make it look good", do not guess the flow.
- **Do not add features or affordances that are not listed.** No extra buttons, no extra nav items, no onboarding steps, no tooltips, no badges, no upsell.
- **Do not substitute components.** No modals, sheets, drawers, or overlays for the day view. No native form controls where the spec describes a styled one. No card floating in a field where the spec describes a full-screen surface.
- **Sections marked "still to come" are not permission to design them.** Wait for the next batch.
- **Where this document is silent, ask. Do not decide.** A message that says "I assumed…" is a failure of this brief.
- **Respect the art direction absolutely:** accent = logo colour sampled from the logo file; grid background everywhere, recoloured per surface; real hierarchy between headline, body and muted text.
- **This is a single rebuild, not an incremental patch of the existing code.** Match the spec, not the old implementation.
