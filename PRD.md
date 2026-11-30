# PRD — Digii Admin Interface Improvements

| Field | Value |
|---|---|
| Product | Digii (Digiicampus) admin experience: legacy shell + V2 modules |
| Document owner | Prashant C |
| Status | Draft v1.7 |
| Created | 2026-11-14 |
| Evidence | [Interface review & risk analysis](docs/superpowers/plans/2026-11-14-digii-admin-interface-review.md) |
| Process | [Safe change process](docs/SAFE-CHANGE-PROCESS.md) |
| Change log | [CHANGELOG.md](CHANGELOG.md) |

---

## 1. Problem
Administrators work across two different products stitched together: a legacy AngularJS 1.3 shell and a newer React V2 app. Navigation is a flat wall of 76 tiles, some of which lead to "no permission" pages. Accessibility is close to zero on legacy screens. The front end also carries security and privacy risks: a session-style token readable by JavaScript, a permissive CSP, end-of-life libraries, and personal data and trackers in the browser.

## 2. Goals
1. Remove the critical and high security and privacy risks visible from the browser.
2. Let any admin reach their module in ≤ 2 actions, with no dead-end (403) tiles.
3. Reach WCAG 2.1 AA basics (Lighthouse accessibility ≥ 90) on the main admin screens.
4. Give legacy and V2 one consistent look and navigation.

## 3. Non-goals
- Rebuilding business logic (fees, exams, admissions rules).
- New modules or features beyond what's listed below.
- Redesigning the student and faculty mobile app.

## 4. Users
| Persona | Need |
|---|---|
| Institution administrator | Find and run admin tasks quickly; trust that the data is correct |
| Department/limited admin | See only what they're allowed to use |
| Faculty | Post, mark attendance and enter marks without friction |
| Screen-reader/keyboard user | Operate every control |
| IT/security reviewer at the institution | Confidence that student data is protected |

## 5. Baseline metrics (measured 2026-11-14)
| Metric | Baseline | Target |
|---|---|---|
| Images without alt text (`/feed`) | 193 / 193 | 0 |
| Unlabeled interactive controls (`/feed`) | 411 | 0 |
| Unlabeled controls (Examination Planner) | 814 / 1,630 | 0 |
| Console tiles that lead to a 403 (sample of 15) | 3 | 0 |
| Modules opening in a new tab | 38 / 76 | 0 by default |
| Distinct font sizes (`/feed`) | 21 | ≤ 8 |
| AngularJS watchers (`/feed`) | ~14,700 | < 3,000 |
| CKEditor instances on feed load | 36 | 0–1 |
| Legacy JS on feed (minified) | ~17.5 MB | migration-tracked |
| V2 entry chunk (raw) | ~20 MB | < 500 KB gzipped |
| Third-party scripts with SRI | 2 / 21 | all |
| JS-readable token cookies | 1 (`user`) | 0 |
| Analytics products loaded | 3× GA4, Google Ads, Amplitude, CF Insights | 1, behind consent |

## 6. Requirements

Priority: **P0** must ship first, **P1** next, **P2** later. Lane: **A** = admin configuration, **B** = vendor code, **C** = prototype. Status: `Proposed` → `Prototyped` → `Approved` → `In progress` → `In pilot` → `Done` / `Rejected`.

Prototype for NAV-01 to NAV-06 and A11Y-03: [Admin Console canvas](https://claude.ai/artifact/JPtGW3dRngKmZZC48W1mKv) (source in `prototypes/admin-console/`).

### 6.1 Security & privacy (P0)
| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| SEC-01 | Credential cookies are `HttpOnly; Secure; SameSite` | `document.cookie` shows no 3-part token | B | Proposed |
| SEC-02 | User API returns a slim DTO with no `password`/`token`/`key` fields | Keys are absent from the `userInfo` payload | B | Proposed |
| SEC-03 | No personal data persisted in `localStorage`; cleared on logout | After logout, no `userInfo`/`collegeConfig` keys remain | B | Proposed |
| SEC-04 | CSP without `unsafe-eval`, nonce-based scripts, explicit host allowlist (via Report-Only first) | Enforced CSP header has no `unsafe-*` and no bare `https:` | B | Proposed |
| SEC-05 | SRI or self-hosting for every third-party script; payment SDKs only on payment pages; remove `jsonip.com` and the `wiris.net/demo` endpoint | All script tags have `integrity`; feed loads no payment SDK | B | Proposed |
| SEC-06 | CKEditor ≥ 4.25 LTS, jQuery ≥ 3.7, Moment updated; AngularJS debug info off | No "not secure" console error; `angular.element(document.body).scope()` returns undefined | B | Proposed |
| SEC-07 | Single valid `X-Frame-Options: DENY` | Header has one value | B | Proposed |
| PRV-01 | One analytics product, loaded only after consent (legacy and V2) | No analytics requests before consent | B | Proposed |
| PRV-02 | Mask email/phone in tables by role | A limited role sees masked values | A/B | Proposed |

### 6.2 Accessibility (P0)
| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| A11Y-01 | `<html lang>` set; alt text on images; labels on icon-only buttons | Baseline counts in section 5 reach 0 | B | Proposed |
| A11Y-02 | Modals are proper dialogs (role, `aria-modal`, focus trap, Esc) | axe reports no dialog violations | B | Proposed |
| A11Y-03 | Whole console tile (icon + label) is the click target | Clicking the label opens the module | B | Prototyped |

### 6.3 Navigation & information architecture (P1)
| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| NAV-01 | Console tiles built from the same privilege check as module routes | Zero tiles lead to a 403 for any test role | A (interim: Roles & Privileges) / B | Prototyped |
| NAV-02 | Pinned and Recently used rows, per-tile descriptions, unique icons | Prototype approved, then shipped | C → B | Prototyped |
| NAV-03 | Merge Attendance V1/V2; rename duplicate "Reports"; rename "Digii AI" to "AI Credits" | No "V1/V2" in tile names | B | Prototyped |
| NAV-04 | Search shows per-group match counts and highlights; `Ctrl+K` command palette | "HR Management · 2 of 7" shown for "attend" | B | Prototyped |
| NAV-05 | One no-access page with a "Request access" action | Legacy and V2 show the same page | B | Prototyped |
| NAV-06 | Modules open in the same tab, with breadcrumbs | Console → module → back stays in one tab | B | Prototyped |

### 6.4 Consistency & content (P1–P2)
| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| UI-01 | V2 header and one local-navigation pattern on every page | Visual review of 10 modules passes | B | Proposed |
| UI-02 | Design tokens: ≤ 8 font sizes, one brand red, one icon set | Computed font sizes on `/feed` ≤ 8 | B | Proposed |
| UI-03 | Salutation modal is skippable and prefilled, with corrected options (Mr., Ms., Mrs., Miss, Mx., Dr., Prof., …; no marital descriptions) | Modal can be closed; option list matches | A (if configurable) / B | Proposed |
| UI-04 | One brand name, sentence-case buttons, current batch as default, formatted numbers | Copy review passes | A/B | Proposed |
| UI-05 | Calendar month/week grid view | Grid view available | B | Proposed |

### 6.5 Data presentation (P2)
| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| DATA-01 | One authoritative student lifecycle field drives chip, year and status | No contradictory rows in a 100-row sample | B | Proposed |
| DATA-02 | No duplicate audit entries; timestamps in IST; user and entity filters | Same action logged once; timezone shown | B | Proposed |
| DATA-03 | Tables: page-size choice, jump-to-page, compact density, column picker, status legend | All default columns fit at 1440px | B | Proposed |
| DATA-04 | Helpful empty states with the main action | Dues empty state shows "Create a due" guidance | B | Proposed |

### 6.6 Performance (P2)
| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| PERF-01 | One lazy CKEditor instance; no repeated version checks | Feed load: ≤ 1 instance, < 5 iframes | B | Proposed |
| PERF-02 | Feed watchers < 3,000 (one-time bindings, pagination) | Measured count | B | Proposed |
| PERF-03 | Split the V2 entry chunk; confirm Brotli/gzip | Entry < 500 KB gzipped | B | Proposed |
| PERF-04 | One `/api/home` aggregation call; consistent `/api/v{n}` naming | Feed makes ≤ 5 API calls on load | B | Proposed |

### 6.7 Campus Help Centre: complaint ticketing across Student, Faculty and Maintenance portals (P1)
**Problem:** Students report maintenance issues (fans, taps, Wi-Fi, furniture) informally or through a one-way form. They don't know who has the complaint, whether it was approved, or when it will be fixed, so they complain again. Faculty approvals happen over chat with no record, and vendors can't report progress in one place.

**Model:** Three role portals inside one institution tenant share one ticket record. Design rules: [docs/design/DESIGN.md](docs/design/DESIGN.md).

**Interaction decided (2026-11-29).** The team chose these from the workbench's "Decide the interaction" panel, which has now been removed:
| Decision | Chosen |
|---|---|
| How faculty approve | One tap + confirm (name and time recorded); no signature |
| Which complaints need approval | Furniture, room change and vendor quotes |
| How students see progress | Vertical timeline |
| How vendors report progress | Quick-update chips |
| Who closes a fixed ticket | Closes when fixed; the student can reopen it |
| How people are notified | Bell badge + inbox, and a pop-up message |

| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| HELP-01 | Student raises a ticket: category, location, urgency, optional photo, description | Empty or short (< 10 characters) description shows inline errors and creates no ticket | C → B | Prototyped |
| HELP-02 | Duplicate guard: same category and place already open → offer to follow it | "Follow" adds the student; the ticket shows "Reported by N students" | C → B | Prototyped |
| HELP-03 | Rule-based routing: Furniture, Room change, or any vendor quote needs faculty approval; the rest go straight to maintenance, with faculty informed | A routing checkpoint in the journey states which path was taken | C → B | Prototyped |
| HELP-04 | Faculty approve with one tap and a confirmation, decline with a reason, or ask for details | The approver's name and time appear in every portal's journey; decline shows the reason to the student | C → B | Prototyped |
| HELP-05 | Maintenance accepts a job with an ETA, can send a quote (which triggers approval), starts work, posts quick progress updates with notes, puts the job on hold with a reason, resumes, and marks it fixed with a note | Each action adds a checkpoint visible to the student without reload | C → B | Prototyped |
| HELP-06 | Student ticket journey: done checkpoints (time, actor, note), one current checkpoint naming who it's waiting on, and upcoming checkpoints | The current step is always named; a declined ticket shows as blocked | C → B | Prototyped |
| HELP-07 | A fixed ticket closes when maintenance marks it fixed; the student is told and can reopen it with a note | Reopen notifies maintenance and returns the job to In progress | C → B | Prototyped |
| HELP-08 | Student replies to a faculty request for details | The ticket returns to faculty approval with the reply in the journey | C → B | Prototyped |
| HELP-09 | Cross-portal notifications with unread badges and a "New for you" list | Badge clears only for the portal being viewed | C → B | Prototyped |
| HELP-10 | Accessible by design: real controls, labels, visible focus, 44px targets, status never shown by colour alone, reduced-motion respected | axe check shows no critical issues (to be run on the production build) | B | Proposed |
| HELP-11 | Student home dashboard and maintenance dashboard, request confirmation page, ticket filters, visit-time offer and confirmation, ticket messages, admin queue with counts, filters and sorting, technician assignment, staff-only notes, feedback comment (workbook pages 2–7 and 9–11) | Every page in `docs/NAVIGATION-COVERAGE.md` reachable in the prototype | C → B | Prototyped |

### 6.8 Student profile (P1)
| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| PROF-01 | A student can change their display name | 2–60 characters, letters, spaces and `.` `'` `-` only; inline error otherwise; the new name appears on tickets, queues, messages and the placement record; the registered name in college records is unchanged | C → B | Prototyped |
| PROF-02 | A student can upload, change or remove a profile photo | Images only; resized before saving; shown in the portal header and wherever staff see the student | C → B | Prototyped |

### 6.9 Placements (P1)
| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| PLC-01 | Faculty keep a database of student placement records (name, roll no., programme, company, role, package, status, round) | Add and edit records; counts by status; filter and search; one record per roll number | C → B | Prototyped |
| PLC-02 | Faculty post live interview and placement updates with an audience | Students see a new update without reloading, with a notification and a "Live" marker | C → B | Prototyped |
| PLC-03 | Changing a record to Placed or Offer received tells students automatically | An update is posted with the company and role | C → B | Prototyped |
| PLC-04 | A student sees their own placement status | Status, company, role and next round shown in Student › Placements | C → B | Prototyped |
| PLC-06 | Drive eligibility | Each drive's cut-offs (TGPA, attendance, major) are checked against the student's record with a text label per check; a drive that fails cannot be applied to | C → B | Prototyped |
| PLC-05 | "Shortlisted students only" updates reach only shortlisted students | Students not on the shortlist do not see the update | B | Proposed |

### 6.10 Student portal (P1)
**Problem:** Students find timetables, mess timings, results and outpass rules in different places, and the official channel is noisy. Source: the team's ideation notes; the live student side of Digii has not been reviewed yet (see ADD-01). Design: [student portal plan](docs/superpowers/specs/2026-11-28-digii-student-portal-design.md). Prototype: `prototypes/help-centre-app/` (modules in `src/`, tests in `tests/`).

**Provisional decisions** (the plan's proposed defaults, used by the prototype until the institution signs off):
| # | Decision | Provisional answer |
|---|---|---|
| D1 | Outpass without approval | Day outing: leave in an hourly gate slot between 06:00 and 20:00, back by 21:00; instant pass, warden and guardian informed. Overnight or leave: warden approves. (No under-18 rule: XIME PGDM students are graduates on a compulsory residential programme.) Slot size and curfew are sample values. |
| D2 | Feedback anonymity | Anonymous; faculty see results only with 5 or more replies |
| D3 | Sentiment scores | Used to sort and summarise only; a person reads comments before acting |
| D4 | Messenger "private space" | Deferred until the scope is decided |
| D5 | Who may post to Home | Named publishers; a category and audience on every post; students can mute non-mandatory categories |
| D6 | Source of timetable, mess and marks data | Term 5 timetable, courses, groups, faculty and rooms from the team's timetable sheet (data/timetable-term5.json); marks, attendance and students are sample data shaped on XIME Bangalore's public PGDM structure (trimesters, Term 2 core courses, 85% attendance bar, end-term up to 40%); ask the vendor which Digii modules own the real data |

| ID | Requirement | Acceptance criteria | Lane | Status |
|---|---|---|---|---|
| SRCH-01 | One search across the student portal | Since ASK-01 the box is in Ask Digii. A query returns grouped results (notices, tickets, timetable, mess, results, outpass) with counts, and opening one goes to it. Actions do things: book a popular gate slot, raise a Wi-Fi request, open a course's marks and attendance, open fees | C → B | Prototyped |
| HOME-01 | Home shows news, official updates and achievements | Each post has a category, publisher and date; students filter by category | C → B | Prototyped |
| HOME-02 | Event announcements without spam | Only named publishers post; each post targets an audience; the same post twice within 7 days is refused | C → B | Prototyped |
| ADD-06 | Notification preferences | Official posts cannot be muted; other categories can; only urgent posts send a notification | C → B | Prototyped |
| TT-01 | Timetable updates itself | A faculty change reaches only the students in that course group, marked "Moved", "Cancelled" or "New" with the reason, and they get a notification | C → B | Prototyped |
| TT-02 | Holidays highlighted | Holidays are labelled in text and their classes are not shown | C → B | Prototyped |
| TT-03 | Personal timetable from the master sheet | A student sees only their section's periods (IB or BA courses), the groups of their electives, and common periods for their section, in a grid like the master sheet (days by time slots, stream colours, long periods spanning their slots); an Agenda (one day at a time) is the default when the portal is narrower than 1000px, so phones never scroll sideways | C → B | Prototyped |
| TT-04 | Tap a period for details | A popup shows course, code, group, faculty, room (with room notes), timetable block and what changed; Esc closes it and focus returns | C → B | Prototyped |
| TT-05 | Reschedule to the next free slot | Faculty see the next 3 slots where every section is free (no lunch, holiday or Sunday) and confirm one; a clashing time is refused | C → B | Prototyped |
| TT-06 | Add a session | Faculty add an extra session in a free slot; students in that group see it marked "New" and are notified | C → B | Prototyped |
| ADD-03 | Attendance by subject | Each subject shows held, attended and %; below 75% shows how many classes are needed | C → B | Prototyped |
| ADD-07 | Attendance at a glance | Today shows the 3 courses closest to the 85% line; the Attendance view sorts every course by risk with an 85% marker, a text label on every bar, and a what-if for missing more classes | C → B | Prototyped |
| MESS-01 | Consistent mess timetable with venue | Every meal shows time and venue; a change is announced | C → B | Prototyped |
| MESS-03 | Rate a meal and see the week | Diet labels on every meal (worked out from the menu text, with an allergy caution); a served meal takes a 1-tap Good / Okay / Issue rating that can be changed for 2 hours; a 7-day ratings chart with tags; a rebate prompt that counts the meals an overnight pass of 2+ nights covers | C → B | Prototyped |
| MESS-02 | Special mess events | An event shows date, time and place, on the mess page and the notice board | C → B | Prototyped |
| RES-01 | Transparent scores | Every component shows weight, marks and weighted marks; they add up to the total | C → B | Prototyped |
| RES-02 | Results in a separate tab | A Results tab; unpublished results are not shown | C → B | Prototyped |
| RES-03 | Marks as charts | Term 5 weighted marks as stacked bars by component and Term 3 totals ranked with the TGPA; each has a text readout (tap, hover or focus) and a table view | C → B | Prototyped |
| RES-05 | What-if planner | Sliders for expected project and end-term marks show projected totals, grades and TGPA; only published marks count as known; the course closest to the next grade is named with the end-term mark it needs | C → B | Prototyped |
| RES-04 | Exam schedule | An Exams view lists each end-term exam with date, time, room and seat, and the hall ticket status | C → B | Prototyped |
| ADD-05 | Marks query | A student raises a query on a component; faculty answer it; a revised mark updates the total | C → B | Prototyped |
| FDBK-01 | Rating in feedback | Each question takes a 1–5 rating; one response per student per form | C → B | Prototyped |
| FDBK-02 | Dynamic submission time | Each form has open and close times; outside them submission is refused | C → B | Prototyped |
| FDBK-04 | One question at a time | The form shows one question with 1–5 buttons and progress; a tap moves on, a keyboard choice waits for Next; Back keeps the answer; an anonymity notice explains D2 | C → B | Prototyped |
| FDBK-03 | Sentiment and analytics | Averages, response count and sentiment shown only after the form closes and with 5+ replies; responses kept in an order that cannot be linked to respondents; no alert per reply; sentiment labelled as machine-suggested | C → B | Prototyped |
| OUT-01 | Outpass booked like a ticket | Pick a slot with visible capacity; get a pass code at once; a full slot cannot be booked | C → B | Prototyped |
| OUT-03 | Pass in hand | An active pass shows as a card with a large code, a full-screen view for the gate, the return countdown once out, and history under My passes; Today shows it too; gate traffic per hour is a chart with a slider and a table | C → B | Prototyped |
| OUT-02 | Informatory outpass | Day outings within D1 rules need no approval; guardian and warden are informed; the gate allows exit only from 30 min before to 60 min after the booked slot; an unused pass expires; the gate logs exit and return; late returns are flagged | C → B | Prototyped |
| ADD-04 | One deadlines view | Assignments, quizzes, fees, feedback forms and outpass returns in due order | C → B | Prototyped |
| ADD-09 | Help that shows waiting time | Each open request shows how long it has waited in its current step against a target (approval 2 days, assignment 1 day, work 3 days), restarting when the step changes; attached photos open in a viewer; hostel requests by category with average fix time | C → B | Prototyped |
| ADD-10 | Events and deadlines in my calendar | Events take an "I am going" reply; events and deadlines download as .ics calendar files | C → B | Prototyped |
| ADD-11 | Fees and receipts | What is due and when, the share paid this year, and every instalment with a receipt; payment stays on the fee portal | C → B | Prototyped |
| ADD-12 | Phone-first interactions | On phones: class details and notice filters open as swipe-down bottom sheets; the outpass Get my pass bar stays above the dock; the student header stays pinned with title, Ask or search and bell (ASK-01; staff headers still shrink after scrolling down); empty states show a drawing, one sentence and the next action; loading shows skeletons, not spinners | C → B | Prototyped |
| ADD-13 | Book campus spaces | Reading pods, discussion rooms, courts and laundry booked by time block with places left, a usage chart, up to 2 bookings a day, cancel and calendar file (sample capacities and rules) | C → B | Prototyped |
| ADD-15 | Me settings | One Me page: profile, light/dark/system theme, private-help defaults (hide my name, default reader), notification switches (class, request, placement and mess changes; urgent notices always on), which notice categories show on Campus, and a deadline reminder choice (saved, not sent, in the prototype) | C → B | Prototyped |
| ADD-16 | Shorter Today, new Campus section | Today keeps the greeting, Right Now, the to-do list, upcoming deadlines and a one-line Campus link; the notice board and events move to a Campus section | C → B | Prototyped |
| ADD-17 | Warden's private inbox | The warden sees only concerns sent to the warden on duty, with the name hidden when the student chose that; reply, ask once for the name (the student decides; no second ask after a no), mark resolved, open/closed filter, emergency contacts; every open and reply logged | C → B | Prototyped |
| ADD-18 | Feedback motion and phone carousels | Success toasts draw a check on a tap and show a hairline for the time they stay; segmented tabs slide their pill; pull to refresh at the top of Today and Help on phones; the meals swipe as a carousel with real dot buttons on phones, while Right Now shows all three tiles in one row without swiping. No motion on keyboard actions; reduced motion fades only | C → B | Prototyped |
| ADD-19 | Faculty and maintenance in the student-web shell | Faculty and maintenance get the same rail (PC) and dock with More (phone). Faculty opens on Today: next class to teach, approvals waiting, new private concerns, a to-do list and this week's classes; maintenance still opens on the request queue | C → B | Prototyped |
| ADD-20 | Faculty week grid and Courses | Faculty timetable shows a Monday–Saturday week grid on wide screens (agenda on phones); selecting a class opens move or cancel. Approvals show the list and the request side by side on PC. Courses brings each course's marks status and feedback reply rate together, with Marks and Feedback one tap away | C → B | Prototyped |
| ADD-21 | Placements pipeline and service dashboard | Placement coordinators see a pipeline (eligible → offer, share kept at each step), offers by package and drive cards; maintenance gets a service dashboard with requests by category and a day-and-time heatmap. Every chart has a table view. Sample numbers, labelled | C → B | Prototyped |
| ADD-22 | Drawn notice art and timetable fit | Event, achievement and news notices carry a drawing (never photos of people); official and urgent ones stay text-only. The student week grid adds Earlier and Later period buttons with days pinned; below 1024px it opens as the agenda | C → B | Prototyped |
| ADD-14 | Private help | Sensitive concerns (safety, harassment or ragging, health, mental health) go to one chosen reader (Internal Committee, counsellor or warden), with an option to hide the student's name; never in the repair queue or search; emergency contacts with 112 on the same page | C → B | Prototyped |
| ADD-08 | Notifications that wait | The bell opens a popover (a bottom sheet on phones) with a close button and Mark all read; the badge stays until items are opened or marked read | C → B | Prototyped |
| ASK-01 | Pinned header with one Ask or search | The student header stays on screen at every width: name, an "Ask or search" box (Ctrl+K or /) and the bell on a PC; page title, an Ask icon and the bell on a phone. There is no separate search box | C → B | Prototyped |
| ASK-02 | Ask Digii panel that fits the screen | On a wide portal (1100 px or more) the panel docks beside the page, is not modal and stays open while the student moves around; narrower it slides over the page as a dialog; on a phone it fills the screen. Esc first clears the box, then closes; focus returns to the launcher | C → B | Prototyped |
| ASK-03 | Direct answers from the student's own data | While typing, the panel offers "Ask", matching pages and matching items (SRCH-01). Enter answers from the student's timetable, attendance, marks, exams, mess, outpass, fees, deadlines, requests, placements, notices, spaces and feedback, with the source named and a button to the page that holds the detail. It follows up on the last topic ("and tomorrow?"), asks which course when a name is shared, carries out "open …" and theme requests, and falls back to search or Raise a request. Rules over portal data, no AI model in the prototype | C → B | Prototyped |
| ASK-04 | Insights for this student | With nothing typed, the panel shows up to 4 insights ranked by urgency (attendance below or at the line, a request or reply waiting on the student, a deadline in 3 days, the next class, a fee due in 14 days), each opening its page, plus suggested questions | C → B | Prototyped |
| MSG-01 | Messenger private space | Scope decided (D4) | — | Deferred |

## 7. Release plan
1. **Phase 1 (P0):** SEC-*, PRV-*, A11Y-*. Ship through vendor staging, then a pilot tenant.
2. **Phase 2 (P1):** NAV-*, UI-01, UI-03. Prototype first (Lane C).
3. **Phase 3 (P2):** UI-02/04/05, DATA-*, PERF-*, and module-by-module migration of the 38 legacy modules to V2.

## 8. Risks & open questions
- Is the JS-readable `user` cookie the primary session credential? (Needs confirmation from the vendor.)
- Which of these can the vendor ship as tenant configuration (Lane A), and which need a product release?
- The CSP rollout may break inline handlers in legacy modules, so run Report-Only first.
- Mobile and tablet layouts haven't been measured yet.
- Only 15 of 76 modules have been reviewed.

---

## 9. PRD revision history
Every edit to this PRD gets a row here. Interface changes themselves go in [CHANGELOG.md](CHANGELOG.md).

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-11-14 | Prashant C (drafted with Claude) | First draft from the interface review and risk analysis |
| 1.1 | 2026-11-14 | Prashant C (with Claude) | NAV-01–06 and A11Y-03 set to Prototyped; added prototype link and `Prototyped` status |
| 1.2 | 2026-11-14 | Prashant C (with Claude) | Added section 6.7 Campus Help Centre (HELP-01–10) with a 3-portal prototype and DESIGN.md |
| 1.3 | 2026-11-16 | Prashant C (with Claude) | Added HELP-11 (workbook navigation), 6.8 Student profile (PROF-01–02) and 6.9 Placements (PLC-01–05) |
| 1.4 | 2026-11-28 | Prashant C (with Claude) | Added 6.10 Student portal (SRCH, HOME, TT, MESS, RES, FDBK, OUT, ADD items) with provisional decisions D1–D6 |
| 1.5 | 2026-11-28 | Prashant C (with Claude) | 18 student-portal items set to Prototyped; D1 and D6 updated for XIME's PGDM |
| 1.6 | 2026-11-29 | Prashant C (with Claude) | Help Centre interaction decided and fixed in the build (6.7); HELP-04 and HELP-07 follow it |
| 1.7 | 2026-11-29 | Prashant C (with Claude) | Timetable rebuilt from the Term 5 sheet: TT-03 to TT-06 added; electives across tabs follow the sheet; real faculty names shown (team decision) |
| 1.14 | 2026-11-30 | Esanth (with Claude) | Ask Digii as the one place to ask or search: ASK-01 to ASK-04 added; SRCH-01 and ADD-12 updated (search moves into Ask Digii; the student header stays pinned). Proposed by the team; to be checked in the usability test |
| 1.13 | 2026-11-30 | Esanth (with Claude) | Today at a glance, from a review (hypotheses for the usability test, not yet student evidence): ADD-18 Right Now no longer a carousel on phones; HOME-01 greeting at most 44 px (one line on tablet and PC) |
| 1.12 | 2026-11-30 | Prashant C (with Claude) | Redesign batch 5: ADD-19 (faculty and maintenance shells), ADD-20 (faculty week grid, approvals split view, Courses), ADD-21 (placements pipeline, service dashboard), ADD-22 (notice art, timetable fit); faculty opens on Today instead of Approvals |
| 1.11 | 2026-11-30 | Prashant C (with Claude) | Student redesign batch 4: ADD-15 (Me settings), ADD-16 (shorter Today, Campus), ADD-17 (warden's private inbox) and ADD-18 (feedback motion, carousels) added; Today's attendance, request and next-class tiles removed |
| 1.10 | 2026-11-30 | Prashant C (with Claude) | Student redesign batch 3: ADD-12 (phone interactions), ADD-13 (book campus spaces) and ADD-14 (private help) added |
| 1.9 | 2026-11-30 | Prashant C (with Claude) | Student redesign batch 2: MESS-03, RES-05, FDBK-04, ADD-09 to ADD-11 and PLC-06 added; SRCH-01 now includes actions |
| 1.8 | 2026-11-29 | Prashant C (with Claude) | Student redesign batch 1 (UX recommendations document): TT-03 Agenda default on narrow screens; ADD-07, ADD-08, RES-03, RES-04 and OUT-03 added; placements (PLC) work on sample data kept in the browser when there is no college database |
