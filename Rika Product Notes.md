# Rika — Daily Tracker Companion

Running notes from design sessions. Decisions first, open questions after, then a plain-language picture to hand to a dev agent.

Last updated: 2026-12-13

---

## 1. What Rika is

A daily companion that helps the user stay consistent, build habits that were not possible before, and maintain them. **Not** a task manager, not a streak game, not a notification machine.

The goal is not "make the user do something every day." The goal is consistency and capability. The success state of the app is **habits graduating out of the daily screen** because they no longer need the user's attention.

Inherited from the user's paper 7-day tracker: wake/sleep times, habit toggles, a remarks/notes column, and a todo column.

---

## 2. Decisions (locked)

**Model**
- Three column types, not many features: **time** (wake/sleep), **toggle** (habit/activity), **note** (remarks, todo). One generic tracker object with a type. Adding a habit costs one line, not a schema change.
- **The type lives on the habit definition, not on the entry.** Every entry inherits it, so the app never has to guess what a mark means. A habit can be toggle, numeric, time or note; the entry never carries its own type.
- Streaks are a **derived view**, never stored in the data model.
- Two independent scores: **aliveness** (did anything happen today) and **plan adherence** (did the planned things happen). Never averaged together.
- **Adherence never appears on the daily screen.** A "1 of 3" counter there is a scoreboard and brings back streak pressure. It appears only in the **weekly read**, as one clause, because a week is the right size for a judgement and a day is not.
- Adherence is computed by the server AI and rendered only in the weekly read — not as a client-side widget.
- Unplanned wins are recorded in notes/remarks and **named**, not swallowed ("wrote a page, didn't lift"). Aliveness saves the mood; it never earns consistency praise.
- Reasons for slips are stored as **typed tags** (sick / busy / away / no reason), not free text, so patterns can be found later.

**Interaction**
- First screen on open: **one question, once**. Not a menu, not a dashboard.
- Waking example: open → "what time did you wake up?" → answer now or enter the time → app shows the next activity in line → user taps to acknowledge.
- The acknowledgement action is **contextual** — "I got it" is only one case; the button changes with the task type (got it / done / log it / etc).
- **Acknowledgement means "I understand", never "done."** It exists because it is normal to forget what the next thing is. It silences the re-ask for that slot and nothing more.
- **Only a real answer marks completion** — answering the question, ticking at the end of the activity, entering a time, or entering notes.
- The user may close the app without acknowledging and come back later; the slot stays open. A slot marked done later in the day is legitimate, not a failure.
- If the user does not act before the next slot, the next open shows the reminder again. It clears when acknowledged or when the activity window passes.
- Single-screen-first, but the app is **not** locked to one screen. Depth is one tap away.
- One small "something else" affordance so unplanned logging never becomes a cage.

**The daily nudge**
- **Rika does not push, she nudges — once a day, every day, unconditionally.** Even a day with nothing logged gets it.
- The nudge is **content-free and factual**: it marks that the day exists and is open. It never asks a question, never reports a number, never scolds.
- **Wording: a bare day marker — "Day 6".** No verb, no claims. "Day 6 is updated" implies an update that may not have happened; anything warmer implies the user owes an entry. A day number is honest and stays boring.
- **One per day, hard cap.** No follow-ups if ignored, no escalation, no second nudge later the same evening.
- Its purpose is a gentle reason to open the app, nothing more. Anything it adds — a stat, a streak, a missed count — would turn a reminder into pressure.
- Because it is the only recurring notification, it must stay boring. The moment it becomes interesting it becomes noise.

**Unplanned wins**
- Rika never asks "what did you do today?" cold. The note affordance is simply *visible* on the evening catch-up, so an unplanned win has somewhere to land while the day is already in mind.
- The one exception: a habit left unlogged **and** a day with no entries at all, where Rika may offer one soft line ("anything unplanned worth keeping?"). Once a week at most.
- Unplanned wins keep the user coming back, so the app cannot be blind to them — but prompting daily turns the note field into a chore, and a chore is a form.

**Depth vs retirement**
- **Depth wins.** On a steady week Rika asks about *quality* rather than existence, because that is where a companion lives and what makes her feel like she understands the user instead of counting them.
- **Retirement is silent bookkeeping, not a feature.** An automatic item simply stops being asked about and moves to a background list. No ceremony, no "this is a habit now" congratulations.
- Together these answer "a quiet app looks dead" without inventing events.

**Cold start (first two weeks)**
- No history, so no appetite model. Start quieter than the steady state and earn volume.
- **Days 1–3:** one proposal a day, evening only. Nothing else. This doubles as timing calibration.
- **Days 4–10:** add only items the user has actually answered. Never ask about a habit that has been ignored twice.
- Onboarding says this plainly — Rika starts quiet and speaks more only if the user responds. The two weeks are the proof.
- **Never launch loud and shrink.** Firing everything at the start is the bombardment the user said he would delete the app over.

**Slot states and catch-up**
- Three states per slot: `unseen` → `acknowledged` (understood, not done) → `resolved` (done / skipped / logged). Plus `unlogged`.
- **`unlogged` is its own category**, shown clearly as *"before you opened it — unlogged"*. Never "skipped", never "not done", never red. It means "not recorded", nothing more.
- Slots whose window closed while the app was shut are marked `unlogged`; the app asks about the live slot, not the backlog.
- **Backfilling is always allowed.** If the user wants to log the whole morning in the afternoon, they tick, enter a time, or enter notes — freely, whenever there is room. `unlogged` is not terminal.
- Free windows (lunch, unallocated hours) are the natural catch-up moments, not new questions to answer.
- **Rika proposes catch-up once a day** — typically in the evening, when most users are free. The user may accept (a short guided pass) or decline, and the day stays silent.
- **Backfill is bounded by the week, not by a clock.** Any day in the current week can be edited until the week closes; the week starts on the user's chosen day (Monday for the user) and a fresh page opens on the last night (Sunday), ready for the coming week.
- A missed day inside the current week is fully recoverable. Once the week has closed, it becomes **read-only history** — no reopening, no editing the long-gone past. Only the current week is live.
- **Weeks are never deleted.** A completely missed week is recorded as an empty week, visible in history. That empty week is what the user feels — guilt and lost time, unaided. It is the honest record, not a punishment screen.
- The week-start day is the user's choice; the reset night is the day before it (Sunday for a Monday start).

**Onboarding and learned timing**
- **Setup is consented, up front.** Before tracking begins, Rika collects what it needs to place prompts sensibly: free time, work hours, existing hobbies, sleep pattern. This is what makes the first proposal smart instead of random.
- **The evening proposal is timed from setup, then learned.** The starting time comes from the user's declared routine; thereafter it adapts from what actually worked.
- **Missed proposals are treated as a timing question, not a compliance question.** If the user doesn't respond in the window, the next attempt uses a different window. Rika is debugging the schedule, never the user.
- **Observe, don't ask permission.** When Rika can see where the user actually shows up, she adopts it. She never asks "is this time ok?" unless the evidence is genuinely split — asking costs the interaction the learning was meant to save.

**Timing logic**
- **Two failure signals, kept apart.** *Didn't open* means the time is wrong. *Opened and dismissed* means the ask is wrong. Never collapse them into "missed", or Rika fixes the hour when the real fault was the item.
- **A window, not an instant.** Proposals live inside a range (e.g. 8–10pm) and fire when the user is already in the app, not at a fixed minute.
- **Unprompted logging is the strongest signal** — it is proof of the real window. Record it silently and move the anchor, no question asked.
- **Two clean answers settle it.** A new answer time is promoted to baseline immediately; only non-answers justify movement.
- **Cap the movement.** Never more than ~90 minutes from the anchor, never on consecutive days.
- **After it settles, stay quiet a month.** Reopen only on real change: the user edits their routine, or three weeks show a different active hour.
- This is not a streak game. It is a strategy that builds consistency, not a chain to protect.

**Intelligence (the companion)**
- Rika decides **what to ask and how much to ask** from time of day, last-open gap, history per item, and whether it is already logged.
- **Deterministic core, model at the edge**: rules decide *what* is asked; language generation decides only *phrasing and length*.
- **Legible reasoning**: a surprising question shows one short line of why ("you usually chest on Fridays, it's 7pm").
- **Bias toward asking less.** A missed log is cheap; an annoying question costs a day of app opens.
- **Appetite decays with dismissals**, tracked per question type. Learned, not configured.
- **Evening catch-up**: if the user shows up late, offer one sentence of summary plus one open invitation. No backlog walkthrough. If ignored, the day stays empty and Rika says nothing.
- If the user hasn't logged once that day, Rika either marks the day empty or asks once, nicely, whether they want to share progress.

**Tone and psychology**
- The engine is **quietness, guilt and responsibility** — the user's own, from seeing empty days. No push, no red blocks, no punishment, no "we miss you".
- Rika **never tries to make the user feel something**. She reflects; she does not manufacture.
- **Praise is rare and relative**, never calendar-based. Daily praise is rejected: it becomes wallpaper and is a notification in disguise.
- Praise triggers on **new ground against the user's own baseline** per habit (e.g. reaching a meaningful fraction of their personal best). One praise at a time, ever.
- A user who is consistently good gets **quieter** praise. That is correct and intended.
- No streak pressure unless the user sets it themselves for a specific habit.

**Post-consistency phase** (once consistency is stable)
- Shift from **habit to depth**: same items, questions move to quality/reflection ("how was the chest session?"), so tracking becomes understanding the user rather than ticking tasks.
- Or **retire items** into the background.
- Do not do both at once. Which wins on a steady week is undecided (see open questions).

**Reading the week**
- Not a grid. A **sentence**: "sleep is drifting later, GATE slipped on weekends."
- Insight, not chart.

**Empty states**
- An empty day or week shows one plain factual line — *"No entries"* — set in a slightly different color from normal text: quieter, not red, not alarming. Absence should look deliberate, not like a loading bug.
- No illustrations, no sad copy, no "we miss you". The empty state is the whole guilt mechanism; decorating it would be the app manufacturing emotion.
- **Rika does remark on an empty week — once, on the first day of the next week.** She says it plainly and briefly; the page already shows the absence, so she doesn't dwell. Silence forever read as indifference.
- **The remark is not a verdict, it's a bookmark.** Rika keeps the empty week in mind and, a month later, looks back at it:
  - if the user has improved since, she says so, positively and specifically;
  - if the user has **not** improved, she says **nothing at all**. No callback, no "you still haven't". An old failure is never used against the user.
- This delayed reflection is a required capability, not a nicety: the app must be able to remember a specific week and reference it a month later.

**No external verification**
- The app never tries to verify the outside world. No photos, no proof, no device checks. Any of that turns a companion into a supervisor and breaks the premise.
- The honest substitute is **language**: every line is phrased as *what the user logged*, never *what they did*. "Chest logged" is true; "you did chest" is a claim Rika cannot back.
- This keeps the guilt mechanism honest as well — the empty page is the user's own record, not a verdict the app passed.

**Long memory**
- **Notable spans are remembered indefinitely** — a perfect week, a perfect month, a zero week, a zero month. Rika can reference any of them even a year later.
- Memory works at four granularities: **day, week, month, year.**
- Spans are **stored as first-class records**, not recomputed at render time. A year-old perfect week must still be findable without reconstructing a year of entries.
- The tone rule holds at every age: improvement and hardship can be spoken about warmly; decline and failure are never re-raised as an accusation. A zero week from last winter is remembered, not held against the user.

**How long memory is used**
- Rika reads the past **in service of the present**, not as a scoreboard. Example of the intended voice: *"This winter you're having some rough days — remember last winter, when you were a consistent beast."*
- The rule that makes that line safe: **Rika may name a current rough patch only when she is pairing it with a memory that helps.** She never names difficulty as a standalone observation, and never names it without a reason the user can act on or feel.
- The memory must be **true and specific** — a real perfect week, a real month, a real streak — not a general "you used to be better."
- Ordering matters: the memory is the point of the sentence, the difficulty is context. Flip it and the same words become a reproach.
- **Never** use a past peak as a comparison that implies decline without an exit. The referencing question is always *"does this give the user something to stand on?" — if not, say nothing.*

**Art direction**
- Bright colors, bold style, **no black/dark backgrounds at launch**.
- Ample spacing; large and small type in deliberate contrast — type is the artwork.
- Palette anchored on the user's Frosty Matter theme: lavender `#c4a7e7`, rose `#ebbcba`, on a warm off-white; 10px corner radius.
- Bold numerals, small uppercase-ish labels. The data is thin; the whitespace is the product.

**Collisions and duplicates**
- A two-device collision is **never silently resolved in the backend's favour.** Both entries are kept.
- The server AI reads the pair and decides whether they describe **the same real event**. If they do, they collapse into one; if the values differ, the difference is preserved.
- If a slot was genuinely filled twice, the user is **shown that it happened** rather than having one copy quietly deleted. Nothing is lost, nothing is invented.
- The user's answer is what settles it. The app surfaces; it does not adjudicate silently.

**Time and timestamps**
- **An entry carries the time the user recorded, not the time it was written.** If the user says "woke at 6:10", that is the value stored and shown — forever, even if it was entered at 9pm three days later.
- A machine timestamp still exists, but only for the app's own bookkeeping (sync order, debugging). It is never shown as the entry's time and never overrides a recorded time.
- Anything that happened before the app was opened keeps its real time, not the moment of logging.

**Architecture**
- **One backend, two clients.** Web and mobile share a single server and the same UI and the same functionality; the difference is only the convenience of where the user is.
- **The server holds the truth.** One source of truth, so there are no conflicts to reconcile between two local databases.
- **Two intelligences, split by job:**
  - *Server, heavy* — organizes history, records user behaviour over time, derives baselines, patterns and the weekly sentence. Runs offline from the user's perspective; never in the interaction path.
  - *Client, lightweight* — asks the questions and takes the simple decisions in the moment (what to ask now, what the acknowledge verb is, whether to speak at all). Small enough to answer instantly.
- The rule engine that decides *what to ask* must work from data the client can hold locally, or the daily screen dies when the network is slow.
- **The client holds today only** — today's plan, the habit definitions (type, window, baseline), and a few recent days of answers. That is all the rule engine needs to choose one question.
- **Staleness is a plan question, not a clock question.** A day-old copy is still correct; it only goes wrong if the plan itself changed. Check "has the plan changed since this copy", never "is this copy fresh."
- **The cache is flushed at midnight, every day.** One rule, one trigger — no conditional logic about how much of the day was completed.
- Anything pending is uploaded **before** the flush. Local data is deleted only once the server already has it; if the upload fails, the cache waits and retries rather than dropping entries.
- The midnight flush is also the day's clean slate: the next morning starts with today's plan and nothing else.
- If the plan is stale and the server unreachable, the safe question is always a time or the note field — both are true regardless of schedule.

**Offline fallback: the client asks from the plan it already has.** If the server can't be reached, the client does not show an error or a spinner — it asks the next question from local plan data and queues the answer. The opening question must never depend on a round trip.

**Scope**
- Web app and mobile app exist separately; the user is running his own dev agent on them.
- These notes are product direction, not implementation. No code here.

---

## 3. Open questions — resolved

There are no outstanding open questions. Everything raised so far is either decided above or explicitly deferred to real usage.

**Deferred to usage, not unresolved:** depth vs retirement pace, how aggressive appetite decay should be, and how often a long-memory callback is welcome.

---

## 4. The app in one picture (handoff summary)

**Four states, and the day is a path through them.**

1. **Open — the question.** The app opens to exactly one thing: whatever Rika believes is worth asking right now. Usually a time ("when did you wake?") with two options: *now*, or *type the time*. Nothing else on screen. No menu, no nav, no header stats.
2. **Show the line.** After that answer, Rika presents the next item in line as a single card. The action verb changes with the item: *I got it* / *done* / *log it*.
3. **Close — the day line.** At night, or whenever the day ends, one sentence. Two clauses: something done (aliveness) + plan status (adherence). "Something done — a page written. Plan got one of three; chest slipped."
4. **Silence.** If the user ignores everything, the app says nothing. Empty days stay empty and visible in history, quietly, with no color punishment.

**Behind the screen, Rika holds:**
- A list of trackers, each with a type and a personal baseline.
- A history of what was asked and what was dismissed, per question type.
- A short list of standing rules for *when to speak* — the whole personality lives in that list.

**What Rika must never do:**
- Open with a dashboard.
- Ask more than one question at once unless the user opted into a guided pass.
- Praise on a schedule.
- Colour a missed day red.
- Say something to make the user feel guilty. Guilt is theirs to feel; the app's job is to show the truth and stay quiet.

---

## 5. Handoff notes

- Treat the rule engine (what to ask) and the language layer (how to say it) as separate modules with a clean boundary.
- Build the **empty-day and three-days-away states first**. They decide whether this app survives.
- Every question type needs a dismiss signal recorded, or appetite decay can't work.
- Keep reasoning lines short enough to render in one line on a phone.
