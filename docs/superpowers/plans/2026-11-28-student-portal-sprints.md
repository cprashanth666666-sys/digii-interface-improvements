# Student portal sprints: implementation plan

**Spec:** `docs/superpowers/specs/2026-11-28-digii-student-portal-design.md` (approach A: grow the Help Centre workbench).
**Branch:** `feat/student-portal`. **App:** `prototypes/help-centre-app/`.

## Global constraints
- Prototype only (Lane C). Fake data, no live Digii calls, no real student data.
- Follow `docs/design/DESIGN.md` tokens already in `index.html`; status never by colour alone; new controls ≥ 44px.
- New code lives in `src/*.js`, one file per module, loaded by `<script src>` from `index.html`. `build.mjs` (Node, no dependencies) inlines them into `dist/index.html`, the single page that gets published.
- Modules plug into the core through `window.DigiiCore.register(module)`. Existing Help Centre behaviour must not change.
- Deterministic clock: modules read `DigiiData.now()`, which honours `window.DIGII_NOW` (tests set it).
- Tests: Python Playwright + pytest in `tests/`, run against the built `dist/index.html`. Command: `python -m pytest prototypes/help-centre-app/tests -q`.
- Decisions D1–D6 use the spec's proposed defaults, marked provisional.

## Interfaces
- Core API (Task 1) → used by every later task: `register`, `rerender`, `flash`, `notifyStudent`, `esc`, `S` access, `go(role, tab, sub)`.
- `DigiiData` (Task 1) → students, courses, enrolment, sessions, holidays, clock. Used by Tasks 3–6.
- Search providers (Task 2) → each module adds `search(q)` returning `{group, title, sub, go}`.
- Home hooks (Task 2) → modules add `homeCards()` and `todos()`; deadlines (Task 6) read them.

### Task 1: Sprint 1 — data model, module split, test harness
Core API in `index.html`; `src/data.js`; `build.mjs`; `tests/conftest.py`, `tests/helpers.py` (a11y and overflow checks); smoke tests for the existing raise-ticket and placements flows; PRD section 6.10 with provisional decisions D1–D6.
Tests: `test_sprint1.py` — data model integrity (every enrolment maps to a real course and student; every session maps a course to its faculty), clock override, raise-ticket validation and confirmation still work, a11y checks pass on the student Home.
Expected: all pass. Commit: `feat(student-portal): sprint 1 data model, module API and tests`.

### Task 2: Sprint 2 — Home, announcements, search, mobile
`src/notices.js` (HOME-01, HOME-02, ADD-06) and `src/search.js` (SRCH-01); 375px layout.
Tests: `test_sprint2.py` — a targeted post reaches only its audience; duplicate post within 7 days is refused; Official cannot be muted, News can; urgent post notifies, normal does not; search finds a post and a ticket with group counts and opens the result; no horizontal overflow at 375px.
Commit: `feat(student-portal): sprint 2 notice board, notification preferences and search`.

### Task 3: Sprint 3 — timetable and mess
`src/timetable.js` (TT-01, TT-02, ADD-03 attendance) and `src/mess.js` (MESS-01, MESS-02).
Tests: `test_sprint3.py` — a faculty reschedule reaches enrolled students only and shows "Changed"; holidays are labelled in text and their sessions are suppressed; attendance below 75% warns with classes needed; mess shows timing and venue per meal; a special event appears with time and place; search finds a session and a meal.
Commit: `feat(student-portal): sprint 3 timetable, holidays, attendance and mess`.

### Task 4: Sprint 4 — results and feedback
`src/results.js` (RES-01, RES-02, ADD-05) and `src/feedback.js` (FDBK-01, FDBK-02).
Tests: `test_sprint4.py` — weighted components add up to the shown total; unpublished results stay hidden; a marks query is answered and a revised mark updates the total; a form before opening and after closing rejects submissions; an open form accepts a 1–5 rating once.
Commit: `feat(student-portal): sprint 4 results breakdown, marks queries and feedback forms`.

### Task 5: Sprint 5 — outpass
`src/outpass.js` (OUT-01, OUT-02) with provisional D1.
Tests: `test_sprint5.py` — day outing inside hours issues an instant pass and informs warden; full slot cannot be booked; overnight needs approval; under-18 needs approval; guard verifies a code, logs exit and return; past return-by without return is flagged overdue.
Commit: `feat(student-portal): sprint 5 outpass booking, gate check and overdue flag`.

### Task 6: Sprint 6 — analytics, attendance, deadlines, audit
`src/analytics.js` (FDBK-03 sentiment, D2/D3) and `src/deadlines.js` (ADD-04); full a11y/375px audit across new screens; docs (CHANGELOG 0.7.0, PRD statuses, coverage, interview and usability guide, vendor pack).
Tests: `test_sprint6.py` — fewer than 5 replies hides results; sentiment accuracy ≥ 80% on a hand-labelled set incl. negation and Hinglish; analytics shows sample size; deadlines merge assignments, quizzes, fees and feedback forms in due order; every new tab passes the a11y and overflow checks.
Commit: `feat(student-portal): sprint 6 feedback analytics, deadlines and audit`.
