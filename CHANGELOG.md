# Changelog — Digii Interface

All changes to the Digii interface, plus the features added, are logged here. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

**Rules**
- One row per change. Every row links to a PRD requirement ID ([PRD.md](PRD.md)).
- A change is logged only after it's **live in that environment**, with a tested way to roll it back.
- A revert gets its own row.
- Never paste credentials, tokens or real student data here.

**Columns**
- **Type:** `Added` (new feature) · `Changed` · `Fixed` · `Removed` · `Security` · `Docs`
- **Lane:** `A` admin configuration · `B` vendor code · `C` prototype · `—` documentation
- **Env:** `demo` · `staging` · `pilot` · `production`

---

## Interface change log

| Date | PRD ID | Type | Module / area | Change (before → after) | Lane | Env | By | Verified how | Rollback | Link |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-11-14 | NAV-01–06, A11Y-03 | Added | Admin Console (prototype only) | Flat 76-tile grid → role-trimmed console with pinned/recent rows, tile descriptions, per-group search counts, merged/renamed modules (75), request-access state, same-tab opening | C | prototype | Prashant C (built with Claude) | Clicked through in Chrome: pin, open, recents, 3 roles, locked toggle, search, empty state. 7 bugs found and fixed (see 0.2.1) | Nothing to roll back: the live site is unchanged | [Canvas](https://claude.ai/artifact/JPtGW3dRngKmZZC48W1mKv) · `prototypes/admin-console/` |
| 2026-11-14 | HELP-01–09 | Added | Campus Help Centre (prototype only) | No complaint tracking → 3 role portals (Student, Faculty approver, Maintenance vendor) sharing one ticket, with rule-based approval routing, typed-name signatures, vendor progress updates and a checkpoint journey for the student | C | prototype | Prashant C (built with Claude) | Chrome click-through: validation, duplicate follow, full raise→fix→confirm loop, faculty sign-off, reopen; plus a fresh-reviewer code pass (see 0.3.0) | Nothing to roll back: the live site is unchanged | [Canvas](https://claude.ai/artifact/JPtGW3dRngKmZZC48W1mKv) · `prototypes/admin-console/project/HelpCentre.dc.html` |

| 2026-11-28 | SRCH-01, HOME-01/02, ADD-03–06, TT-01/02, MESS-01/02, RES-01/02, FDBK-01–03, OUT-01/02 | Added | Student portal (prototype only) | Help Centre and placements only → student portal with search, notice board, timetable, attendance, mess, results, marks queries, course feedback with analytics, outpass and deadlines; sample data shaped on XIME Bangalore's PGDM | C | prototype | Prashant C (built with Claude) | 50 automated Playwright tests (function, roles, 44px targets, labels, no overflow at 375 and 1440 px) plus screenshots at 375 px | Nothing to roll back: the live site is unchanged | `prototypes/help-centre-app/` |
| 2026-11-29 | HOME-01/02, TT-03/04, HELP-06, SRCH-01, ADD-04 | Changed | Student portal (prototype only) | Student view with a tab strip and a plain Home → student web design P1 from the Figma plan: Today hero and bento (next class, coming up, my request, notice board, events), left rail on wide screens and a 5-slot bottom dock with More on narrow ones, Light/Dark/System switch in the header, Ctrl+K command palette with actions, and Ask Digii scripted answers with sources | C | prototype | Prashant C (built with Claude) | 111 automated Playwright tests (29 new: layout at 375/768/1440 in light and dark and in the 3-pane view, 44px targets, 14px text floor, contrast, palette, Ask Digii) plus screenshots | Revert the pull request | `prototypes/help-centre-app/` |
| 2026-11-29 | TT-03, ADD-07, ADD-08, RES-03, RES-04, OUT-03, PLC-02/04/05 | Changed | Student portal (prototype only) | Fixes from the UX recommendations document plus a chart layer, built from the approved Figma page "Redesign · Batch 1": Right Now strip and attendance pulse on Today; timetable Agenda / Week grid / Attendance with a risk-sorted chart and a what-if; Term 5 and Term 3 marks charts with readout and table; Exams view with hall ticket status; outpass wallet card, full-screen pass, countdown and gate-traffic chart; notifications as a popover or bottom sheet that keep the badge until read; placements pipeline and sample drives that work without the college database (kept in the browser); workbench bar no longer sticky on phones; validated chart colours for light and dark; press, page and chart motion with a reduced-motion fallback | C | prototype | Prashant C (built with Claude) | 165 automated Playwright tests (54 new: every student screen at 375/390/768/937/1440 in light and dark for overflow, clipping, 44px targets, 14px text and 4.5:1 contrast, a wide fallback font, heading order, reduced motion and no animation on keyboard actions) plus screenshots; code review with 8 findings, all fixed | Nothing to roll back: the live site is unchanged until the PR merges; revert the PR | `prototypes/help-centre-app/` |
| 2026-11-30 | ASK-02, ASK-03, SRCH-01 | Fixed | Student portal (prototype only) | Review of Ask Digii, 9 findings: Esc on the page also closed the docked panel → Esc only acts on it when focus is inside; "what's on the menu" and "attendance summary" gave the day summary, and "hi, …" swallowed the question → the named topic answers; "next Monday" said on a Monday meant today → a week later; outpass and exam questions ignored the day asked → they answer for that day, and Book opens that date; search suggestions could hide whole groups → every group shows, with a count of the rest; "timetable not working" offered a furniture request → whole-word categories; the pinned header offset went stale on resize → recalculated | C | prototype | Prashant C (built with Claude) | 347 automated Playwright tests (22 new in `test_ask_digii_fixes.py`) and 4 site tests | Revert the commit | `prototypes/help-centre-app/` |
| 2026-11-30 | ASK-01–04, SRCH-01, ADD-12 | Changed | Student portal (prototype only) | Separate search box, an Ask Digii button with four scripted topics, and a phone header that shrank and scrolled away → one pinned header (name, "Ask or search" with Ctrl+K and the bell on a PC; title, Ask icon and bell on a phone) and Ask Digii as the one place to ask or search: docks beside the page on wide screens and keeps working while you browse, slides over the page when narrower, fills a phone; typing shows matching pages and items, Enter gives a direct answer from the student's own data (timetable, attendance, marks, exams, mess, outpass, fees, deadlines, requests, placements, notices, spaces, feedback) with its source and a button to the page; follow-ups, course clarification, open-page and theme requests; opens on up to 4 insights ranked by urgency. Rules over sample data, no AI model | C | prototype | Esanth (built with Claude) | 325 automated Playwright tests (42 new in `test_ask_digii.py`; older search, header and theme tests moved to Ask Digii and the pinned header); checked by eye at 375, 390, 900 and 1440 px and in the three-portal view | Nothing to roll back: the live site is unchanged until the PR merges; revert the PR | `prototypes/help-centre-app/` (`src/ask.js`, `src/search.js`, `index.html`) |
| 2026-11-30 | HOME-01, ADD-18 | Changed | Student and faculty portals (prototype only) | Today at a glance, two review findings to confirm in the usability test: (1) on phones Right Now was a swipe carousel showing only Next class → all three tiles in one row without swiping, for students and faculty (the Mess meals carousel stays); (2) the greeting was up to 72 px → at most 44 px: one line on tablet and PC, at most two on a phone | C | prototype | Esanth (built with Claude) | 284 automated Playwright tests (9 new in `test_glance_fixes.py`; the Right Now carousel test retired); checked by eye at 375 and 1440 px | Nothing to roll back: the live site is unchanged until the PR merges; revert the PR | `prototypes/help-centre-app/` |
| 2026-11-30 | MESS-03, RES-05, FDBK-04, ADD-09–11, PLC-06, SRCH-01 | Added | Student portal (prototype only) | Batch 2 from the approved Figma page "Redesign · Batch 2": Mess diet labels, 1-tap meal rating, 7-day ratings chart and rebate prompt; Help waiting time against target, photo viewer, check-in and reopen notes, requests-by-category chart; Results what-if planner; one-question-at-a-time course feedback with an anonymity notice; Ctrl+K actions (book a gate slot, raise a Wi-Fi request, open a course, open fees); placement eligibility checks with Apply; event RSVPs and .ics calendar files for events and deadlines; new Fees and receipts section | C | prototype | Prashant C (built with Claude) | 197 automated Playwright tests (32 new: behaviour, calendar file format, keyboard and focus, every new screen at 375/768/1440 in light and dark for overflow, 44px targets, 14px text and 4.5:1 contrast, heading order) plus screenshots; code review with 4 findings, all fixed | Nothing to roll back: the live site is unchanged until the PR merges; revert the PR | `prototypes/help-centre-app/` |
| 2026-11-30 | ADD-19, ADD-20, ADD-21, ADD-22 | Added | Faculty, maintenance and student portals (prototype only) | Batch 5 from the approved Figma page "Redesign · Batch 5": faculty and maintenance moved into the rail-and-dock shell; faculty Today, week-grid timetable, approvals split view and Courses (marks + feedback); placements pipeline, offers by package and drive cards; maintenance service dashboard with heatmap; drawn art on event, achievement and news notices; Earlier/Later period buttons on the student grid | C | prototype | Prashant C (built with Claude) | 276 automated Playwright tests (23 new in test_batch5.py; 7 older tests moved to the new faculty layout as a requirement change) plus screenshots at 390 and 1440; code review with 4 findings, all fixed | Nothing to roll back: the live site is unchanged until the PR merges; revert the PR | `prototypes/help-centre-app/` |
| 2026-11-30 | ADD-15, ADD-16, ADD-17, ADD-18 | Added | Student portal (prototype only) | Batch 4 from the approved Figma page "Redesign · Batch 4": a Me page with theme, private-help defaults, notification switches, Campus categories and reminder choice; Today shortened, notices and events moved to a new Campus section; the warden's private inbox (name hidden, reply, ask once for the name, resolve); toast check and hairline, sliding tab pill, pull to refresh, phone carousels for Right Now and meals | C | prototype | Prashant C (built with Claude) | 253 automated Playwright tests (27 new; 15 older tests moved to the new Today and Campus layout as a requirement change) plus screenshots at 390 and 1440; code review with 3 findings, all fixed | Nothing to roll back: the live site is unchanged until the PR merges; revert the PR | `prototypes/help-centre-app/` |
| 2026-11-30 | ADD-12, ADD-13, ADD-14 | Added | Student portal (prototype only) | Batch 3 from the approved Figma page "Redesign · Batch 3": phone bottom sheets for class details and notice filters (swipe down to close), a sticky Get my pass bar above the dock, a header that shrinks after scrolling, empty states with drawings, loading skeletons; a new Spaces section (reading pods, discussion rooms, courts, laundry) with places left, usage chart, booking, cancel and calendar file; Private help inside Help with emergency contacts (112) and private concerns to a chosen reader, name optional | C | prototype | Prashant C (built with Claude) | 227 automated Playwright tests (30 new: sheets, sticky bar, header, empty states, skeletons, booking rules, privacy of concerns, escaping, every new screen at 375/768/1440 in light and dark for overflow, targets, text size, contrast and heading order) plus screenshots; code review with 2 findings, both fixed | Nothing to roll back: the live site is unchanged until the PR merges; revert the PR | `prototypes/help-centre-app/` |
<!-- Copy this row for each change:
| 2026-11-20 | NAV-01 | Changed | Admin Console / Roles and Privileges | Gate Pass tile visible to Administrator role → hidden | A | demo | Prashant C | Logged in as test admin; tile absent; Audit Log entry seen | Re-enable privilege "Gate Pass" for role | screenshot link |
-->

## Features added

| Date | Feature | PRD IDs | Env | Notes |
|---|---|---|---|---|
| 2026-11-14 | Admin Console redesign prototype (pins, recents, role trimming, smart search, request access) | NAV-01–06, A11Y-03 | prototype | Live product unchanged; prototype is for review before raising Lane B requests |
| 2026-11-14 | Campus Help Centre: complaint tickets across Student, Faculty and Maintenance portals, with approval signatures and a ticket journey | HELP-01–09 | prototype | Built on the existing "Campus Help Centre Configuration" module idea; design rules in `docs/design/DESIGN.md` |

| 2026-11-28 | Student portal: common search, notice board without spam, timetable that updates itself, attendance against 85%, mess timetable and events, transparent results and marks queries, course feedback with a window and analytics, BookMyShow-style outpass with gate check, one deadlines list | SRCH-01, HOME-01/02, ADD-03–06, TT-01/02, MESS-01/02, RES-01/02, FDBK-01–03, OUT-01/02 | prototype | From the team's ideation notes; decisions D1–D6 are provisional |
---

## Documentation releases

### [0.8.3] - 2026-11-29
#### Docs
- **HOME-01, TT-03/04, HELP-06, PLC-02/04, PROF-01/02, ADD-06** (Lane —): added `docs/design/STUDENT-WEB-PLAN.md`, the design plan for a student-facing web layer. It covers:
  - personas and site map;
  - which 2026 web trends were used and which were rejected;
  - light and dark tokens with measured contrast;
  - a Light / Dark / System theme switch;
  - a per-frame readability checklist;
  - phased delivery and open risks.

  It was designed in a private Figma file (60 frames, light and dark, at 375, 768 and 1440 px). No prototype code or live site changed. Rollback: revert the pull request.

### [0.8.2] - 2026-11-29
#### Docs
- **No PRD ID** (Lane —): onboarding for a second contributor. Added `CONTRIBUTING.md`, `CLAUDE.md`, `.github/CODEOWNERS` and `requirements-dev.txt`; CI now installs test tools from that file. `docs/SAFE-CHANGE-PROCESS.md` no longer says the repository is private. Rollback: revert the pull request.

### [0.8.1] - 2026-11-29
#### Changed
- **The student timetable is now a grid, like the master sheet.** It is the default view. Days run down the side and time slots across, with Saturday in its own small table.
  - Each cell shows only the student's course code and room, tinted with its stream colour from the sheet.
  - Periods that run longer than one slot span the columns they cover, for example the Thursday 15:15–17:15 MA G1 class.
  - A key lists the student's courses. Moved, cancelled and new periods are marked.
  - Tapping a cell opens the same details popup as before.
  - On phones the day column stays in place while you scroll sideways. A List view is still available.

### [0.8.0] - 2026-11-29
#### Added
- **Personal timetable from the Term 5 sheet.** The sheet's grid, legend, faculty and rooms are transcribed into `prototypes/help-centre-app/data/timetable-term5.json` (analysis: `docs/timetable/TIMETABLE-ANALYSIS.md`). Students see only their section's periods, their elective groups and their common periods, in a day or week view. A "Preview as" switch shows other sample students.
- **Tap a period for details.** A popup shows the course, group, faculty, room, room notes, timetable block and what changed. Esc closes it, and keyboard focus stays inside while it's open.
- **Faculty rescheduling.**
  - Move a class to one of the next 3 free slots: every section free, not lunch, a holiday or a Sunday.
  - Pick another free time, cancel, or add a session.
  - Only that course group is told. Times that clash are refused.
  - A "Teaching as" switch picks the faculty member.
#### Changed
- Results, feedback, notices, attendance, search and deadlines use the sheet's electives. Demo student Ananya Rao is in Section B taking B2B G2, BM&IMC G1, FRM G1, MA G1, AIM and VA&AI G1 (clash-free). Real faculty names are shown, by team decision. Term 3 courses and their faculty remain sample data.
- Thursday 15:15–17:15 is an extended MA G1 and ERP class; everyone else has placement talks.
#### Fixed
- International Business periods had no room.

### [0.7.1] - 2026-11-29
#### Changed
- The Help Centre interaction is decided and fixed in the build: one-tap approval with confirmation; furniture, room changes and quotes need approval; vertical timeline; quick-update chips; tickets close when fixed (the student can reopen); bell badge and pop-up alerts. See PRD 6.7.
#### Removed
- The "Decide the interaction" panel, its save button and the loading of saved choices from the page database. The saved choices can no longer override the decided ones.

### [0.7.0] - 2026-11-28
Student portal, built in six sprints on branch `feat/student-portal` (plan: `docs/superpowers/plans/2026-11-28-student-portal-sprints.md`).
#### Added
- **Sprint 1:** shared sample data model (`src/data.js`), a module API in the workbench, a no-dependency build (`node build.mjs` → `dist/index.html`), Playwright tests, PRD 6.10.
- **Sprint 2:** notice board on Home (categories, publisher, audience, 7-day duplicate guard, urgent-only notifications, hide any category except Official) and one search across the portal.
- **Sprint 3:** timetable from the course–faculty–student mapping (faculty moves or cancels a class; only enrolled students are told), labelled holidays, attendance per course against 85%, mess times and venues, menus, announced changes and special events.
- **Sprint 4:** Results tab with weight, marks and weighted marks per component, unpublished marks hidden, TGPA, marks queries; course feedback with 1–5 ratings, anonymous single responses and an open/close window.
- **Sprint 5:** outpass booked from gate slots with seats left; instant day passes that inform warden and guardian; overnight approval; gate check of exit and return; overdue flag.
- **Sprint 6:** feedback analytics shown only with 5+ replies, word-list sentiment with negation and Hinglish (25/25 on an author-labelled set of 25 comments; not validated on real student comments); a "Coming up" deadlines list.
#### Changed
- Sample data now follows XIME Bangalore's public PGDM structure (xime.org/pgdm): six trimesters, Term 2 core course names, 85% attendance bar, end-term up to 40%. Faculty and student names stay fictional; no XIME logo is used.
#### Fixed (from a fresh-reviewer pass of the whole branch)
- Opening a ticket from a Maintenance notification failed when that pane was on the Mess or Gate tab.
- Feedback anonymity: responses and respondents no longer share an order, results wait until the form closes, and faculty no longer get an alert per reply.
- Marks queries alerted Dr. Iyer for other faculty members' courses.
- Timetable moves could clash with another class; they are now refused.
- An unused outpass never expired and blocked the next booking; the gate let students out at any time on the pass date instead of around the booked slot.
- Keyboard focus was lost after every button press; search results and gate checks are now announced to screen readers.
- Term 3 courses showed 0 students in faculty Results; tests now run in India time on any machine.
#### Not done
- Student-side review of live Digii (ADD-01), interviews and usability tests with students (ADD-02), grievance reporting (ADD-07), privacy notice (ADD-08), Messenger (MSG-01, waits for D4). Guides for the research are in `docs/research/`.

### [0.6.0] - 2026-11-16
Built the top 3 recommendations from `docs/UX-IMPROVEMENTS.md`.
#### Changed
- **One "Accept and schedule" step (W1):** maintenance accepts a job by offering visit times (grouped by day, flagged when they fit the student's availability); "Accept with an ETA" stays as the fallback. The ticket can no longer say "Assigned, waiting on you" after a visit is booked.
- **Plain student status words (W2):** Sent to maintenance · Choose a visit time · Visit booked · Being fixed · Paused · Fixed, please check · Closed. Staff keep the detailed states.
- **Action first (U1, W3):** a "To do" card on the student Home with inline buttons (book a visit, confirm a fix, answer a question, reply to an interview invite); ticket pages show *What you can do* first, collapse long histories to the last 3 steps, and keep a sticky **Next:** bar with the one primary action.
- **Placements reach the right people (U2, W4, W5):** records are edited in place under their row; saving tells that student about a new status, round or company; updates can target a real company shortlist (only shortlisted students see them); updates can ask "Will you attend?" with a live attending / can't attend / no reply tally.
#### Fixed
- Pop-up messages pushed content down and caused misclicks; they now float over the pane and let clicks through.
- The sticky bar could not stick in single-portal view.

### [0.5.0] - 2026-11-16
#### Added
- Workbench now covers the DT Project workbook navigation (pages 2–11; login left out by request): student Home dashboard, Maintenance dashboard, request confirmation, ticket filters, availability preferences and real photo upload, visit-time offers and confirmation, ticket messages, admin queue counts, filters and sorting, technician assignment, staff-only notes, feedback comment. Coverage table: `docs/NAVIGATION-COVERAGE.md`.
- Student profile: change display name and photo (PROF-01–02), saved to the page database.
- Placements: faculty placement records database with live student updates (PLC-01–04), seeded with 8 sample records and 3 sample updates.
- Sticky top bar, so the portal and theme switches stay reachable.
#### Fixed
- Scrolling panes shrank tables and lists to zero height.
- Stray scroll arrows on the portal tab bars; status pill stretched full width.

### [0.4.0] - 2026-11-14
#### Added
- Help Centre workbench (`prototypes/help-centre-app/index.html`, [live page](https://claude.ai/artifact/RnJWcs9cTRKsJ6SLPdH5sp)): Student, Faculty and Maintenance portals side by side with no sign-in, all live.
- "Decide the interaction" panel with 6 decisions × 3 working alternatives (approval method, approval routing, student journey style, vendor progress input, who closes a fixed ticket, notification style). Choices save to the page's database (`decisions/current`), so Claude can read them back.
- Light / Dark / System theme switch (defaults to Light).
#### Fixed
- A pop-up message clearing itself re-rendered every pane and could swallow a click in progress; it now removes only the message.

### [0.3.0] - 2026-11-14
#### Added
- Campus Help Centre prototype: Student, Faculty and Maintenance portals in one artboard (`prototypes/admin-console/project/HelpCentre.dc.html`).
- `docs/design/DESIGN.md` design system (stitch format) and PRD section 6.7 (HELP-01–10, PRD v1.2).
#### Fixed (from a fresh-reviewer pass, verified in Chrome)
- A question on another student's ticket stranded it forever: "Ask for details" now only shows when the reporter has a portal.
- A fixed ticket from another student could never close: any affected student can confirm, and faculty can close on the student's behalf.
- Students got notifications for tickets they cannot see, and "View" opened the wrong ticket.
- Progress counted events, so it went backwards on updates and showed declined tickets as full. It now uses a fixed checkpoint scale, and a declined ticket reads "Stopped".
- Declining a quoted job did not tell the vendor.
- Empty ETA after approval; a quote sent before accepting made the vendor accept twice; quotes are now also possible mid-work.
- The duplicate guard ignored the student's own open tickets.
- The toast blocked buttons underneath it.
#### Deferred (minor)
- Drafts are lost when switching portals; some controls are 36–40px (below 44px); the "Details requested" checkpoint uses a done icon; a punctuation-only description gives an empty title; Decline has no confirmation step.

### [0.2.1] - 2026-11-14
#### Fixed (prototype)
- Empty highlight sliver after every tile name when not searching.
- Open and Request-access confirmations appeared off-screen; now a toast fixed to the bottom.
- Duplicate clear buttons in the module search (browser × + Clear).
- Area counts in the sidebar now follow the search.
- Open modules are listed before locked ones in each area.
- Summary counted areas with only locked modules.
#### Added (prototype)
- Search hint when locked modules also match ("1 more module matches, but you don't have access. Show them").

### [0.2.0] - 2026-11-14
#### Added
- Admin Console redesign prototype (Lane C) in `prototypes/admin-console/` and as a private canvas.

### [0.1.0] - 2026-11-14
#### Docs
- Added the interface review and risk analysis covering the feed, Admin Console and 15 modules (`docs/superpowers/plans/2026-11-14-digii-admin-interface-review.md`).
- Added PRD v1.0 with 31 requirements across security, accessibility, navigation, consistency, data and performance (`PRD.md`).
- Added the safe change process with three lanes (configuration, vendor code, prototype) and a 10-step gated workflow (`docs/SAFE-CHANGE-PROCESS.md`).
- Added this changelog and a pull-request template that requires a changelog entry.
