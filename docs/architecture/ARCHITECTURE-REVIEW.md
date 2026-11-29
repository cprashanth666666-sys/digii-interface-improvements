# Architecture review: Digii student portal prototype

**Date:** 2026-11-29 · **Scope:** `prototypes/help-centre-app/` on `feat/student-portal` (PR #1) · **Basis:** the code, 61 passing tests, and the fresh-reviewer findings from 28–29 Nov.

## 1. Where it stands (validated 2026-11-29)
| Check | Result | How checked |
|---|---|---|
| Automated tests | 61 passed | `python -m pytest prototypes/help-centre-app/tests -q` |
| Pull request | #1 open, mergeable, not draft | `gh pr view 1` |
| PRD items | 41 Prototyped, 26 Proposed (admin security, accessibility, data, performance items needing the vendor), 1 Deferred (MSG-01) | Count of status cells in `PRD.md` |
| Size | 11 modules, 1,276 lines of module JS; core `index.html` about 1,150 lines; built page 240 KB | `wc` |
| Review | 0 critical; 11 important fixed with tests; 12 minor deferred | Ledger of the final review |
| Not done | Live student-side review, interviews and usability tests (need people); grievance reporting, privacy notice, Messenger | PRD 6.10 |

## 2. How it is built today
```
index.html (core IIFE: Help Centre, placements, profile, notifications, module API)
   └─ DigiiCore.register(module) ← src/*.js (notices, search, timetable, mess, results, feedback, outpass, analytics, deadlines)
src/data.js  → one in-memory sample model (students, courses, enrolment, sessions, holidays, clock)
Rendering    → every change re-renders the whole board from HTML strings (innerHTML)
State        → module-private variables; resets on reload; placements/profile use the claude.ai page database when present
Build        → build.mjs inlines src/*.js into dist/index.html
```
This was the right shape for fast prototyping: no dependencies, one file to publish, tests that drive the real page. Its limits now show up as defects of the same kind: lost keyboard focus, live regions that never announce, and every module repeating its own form state, validation and notifications.

## 3. Recommended changes at the architecture level
Ordered by value for the next phase. Each names the problem it fixes in this codebase.

| # | Change | Fixes | Effort |
|---|---|---|---|
| A1 | **Component rendering with keyed updates** (Preact or React + TypeScript), replacing whole-board `innerHTML` | Focus loss, IME breaking in search, live regions re-created, scroll juggling in `renderBoard`, string-built HTML that relies on `esc()` everywhere | Large |
| A2 | **URL routing** (`/student/timetable`, `/faculty/results`, `/ticket/HC-1046`) | Notifications and search use private `go:tab:sub` links; Back button and shareable deep links do not work | Small with A1 |
| A3 | **Domain layer separated from UI**: pure functions for attendance maths, clash detection, outpass windows, grading, sentiment, audience matching | Rules live inside render files (`timetable.js`, `outpass.js`); unit tests must run a browser | Medium |
| A4 | **One store and domain events** (`ClassMoved`, `PassIssued`, `QueryAnswered`) with notifications, audit log and deadlines derived from events | Each module calls `notify` itself; the wrong recipient was alerted (review finding); no audit trail | Medium |
| A5 | **Central policy module** for who sees what: audiences, warden/faculty roles, the 5-reply and form-closed rule, anonymity | `ME_FAC='meera'` and visibility checks are spread across files; privacy rules were broken twice in review | Medium |
| A6 | **API contract + mock server** (OpenAPI for each Digii module; Mock Service Worker in the browser) | Sample data is hard-wired; the vendor needs a precise contract (decision D6) | Medium |
| A7 | **Clock and time-zone service** (`Asia/Kolkata` explicit; one place for "now") | Tests depended on the machine's zone; deferred minors on Sunday weeks, past events, datetime-local parsing | Small |
| A8 | **Design tokens → Tailwind theme**, shared by the prototype and the website | Two visual systems (UX finding U10); hand-written CSS strings in `ui.js` | Small to start |
| A9 | **Accessibility primitives**: focus manager, one live-region announcer, dialog, disabled styles | Fixed once in core but still easy to miss in new modules | Small |
| A10 | **Multi-campus tenant config** (Bangalore, Kochi, Chennai: holidays, mess, curfew, slot sizes) | Rules are constants in module files | Small |
| A11 | **Notification service with priority and channels** (in-app now, SMS/e-mail later; urgent vs digest; per-user preferences) | Spam control is only implemented on the notice board | Medium |
| A12 | **Offline-first PWA** for timetable, mess and the outpass code | Students need the pass code at the gate even with poor signal | Medium |

**Suggested path:** keep the current prototype as the reference and test oracle. Build A1–A3, A7 and A8 together as the next version, porting one module at a time behind the existing Playwright tests. Then do A4–A6 when the vendor conversation starts.

## 4. What should stay
- Tests that drive the real page in a browser, plus the 44 px, label and no-overflow checks.
- Sample data clearly labelled; provisional decisions recorded in the PRD.
- Privacy rules (anonymous feedback, 5-reply minimum, results after closing) as acceptance criteria, now with tests.
