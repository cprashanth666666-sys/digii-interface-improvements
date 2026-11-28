# Navigation coverage: DT Project workbook vs the Help Centre workbench

Source: `DT Project WB.xlsx` (Sheet1, 11 pages). Prototype: [Help Centre workbench](https://claude.ai/artifact/RnJWcs9cTRKsJ6SLPdH5sp), source `prototypes/help-centre-app/index.html`.
Checked on 2026-11-16 by clicking through in Chrome. "Before" is the version 0.4.0 workbench; "Now" is version 0.5.0.

| # | Workbook page | Key components (workbook) | Main action / navigation (workbook) | Before | Now | Where in the prototype |
|---|---|---|---|---|---|---|
| 1 | Login | Logo, ID/email, password, sign in | Login → Dashboard | Not built | **Left out on purpose** (no sign-in for now) | The three panes stand in for three signed-in people |
| 2 | Main dashboard | Attendance, subjects, assignments, quizzes, term grade, Hostel Maintenance tile, recent updates | Maintenance tile → Maintenance dashboard | Missing | **Built and checked** | Student › Home (academic tiles are marked "sample data") |
| 3 | Maintenance dashboard | Open ticket count, recent tickets, Raise a Request, My Tickets link | Raise request / open ticket | Partial | **Built and checked** | Student › Maintenance |
| 4 | Raise a request | Form fields, photo upload, urgency, availability preferences | Submit → Confirmation | Partial | **Built and checked** (real photo upload; availability chips) | Student › Maintenance › Raise a request |
| 5 | Submission confirmation | Ticket ID, issue summary, expected next step | View ticket / Back to dashboard | Missing | **Built and checked** | Shown after Submit |
| 6 | My tickets | Ticket cards, filters, status labels | Select ticket → Ticket detail | Partial | **Built** (All / Needs action / Open / Closed filters) | Student › Maintenance › My tickets |
| 7 | Ticket detail | Issue details, status timeline, messages, assigned team, offered slots, confirmed appointment, completion note | Confirm slot / Send message / Reopen | Partial | **Built and checked** (slots, appointment, messages; completion note sits in the timeline) | Any ticket in the Student pane |
| 8 | Admin login / role view | Role-based sign in or demo role selector | Admin dashboard | Present | **Present** | Top bar: All three / Student / Faculty / Maintenance |
| 9 | Admin dashboard | Queue, priority sorting, filters, ticket counts | Open ticket → Review | Partial | **Built and checked** (count tiles act as filters; sort by priority / newest / oldest) | Maintenance › Request queue |
| 10 | Admin ticket detail | Student/room details, issue, attachment, assign team, status control, slot creator, notes | Assign / Offer slots / Update status | Partial | **Built and checked** (assign technician, slot creator with availability match, staff-only notes) | Any ticket in the Maintenance pane |
| 11 | Feedback | 1–5 rating and optional comment | Submit feedback | Partial | **Built** (rating + comment on "Yes, it is fixed") | Student › a fixed ticket |

## Added on request (not in the workbook)

| Feature | What it does | Where | Checked |
|---|---|---|---|
| Student profile | Change display name and profile photo; validated name (2–60 letters, spaces, `.` `'` `-`); the new name and photo show on tickets, the queue, messages and placement records; saved to the page database (`profiles/ananya`) | Student › Profile | Name change propagated to Faculty and Maintenance and survived a reload. Photo upload not exercised (my browser tool cannot use a file picker) |
| Placement database | Faculty keep records (student, roll no., programme, company, role, package, status, round) with counts, status filters and search; add or edit records; saved in `placements/<roll no.>` | Faculty › Placements | Edit Arjun Nair → Placed 8.2 LPA updated the table and counts live |
| Live placement updates | Faculty post interview or placement updates (company, message, audience); marking someone Placed or Offer received posts one automatically; students see a live feed, a "Live" marker and a notification | Faculty › Placements → Student › Placements and Home tile | Auto-post reached the Student pane (badge + feed) without a reload |

## Student portal (added 2026-11-28, from the ideation notes)

| Feature | Student | Faculty | Maintenance | Checked |
|---|---|---|---|---|
| Common search | Search bar on every student tab | – | – | Automated test |
| Notice board and preferences | Home › Notice board | Notices (post with audience) | – | Automated test |
| Timetable, holidays, attendance | Timetable | Timetable (move or cancel a class) | – | Automated test + 375 px screenshot |
| Mess | Mess | – | Mess (times, venue, events) | Automated test + screenshot |
| Results and marks queries | Results › Marks | Results (publish, answer queries) | – | Automated test + screenshot |
| Course feedback and analytics | Results › Course feedback | Feedback (create, extend, results) | – | Automated test + screenshot |
| Outpass | Outpass | Outpass (warden view) | Gate | Automated test + screenshot |
| Deadlines | Home › Coming up | – | – | Automated test + screenshot |

## Known gaps
- Login is out of scope for this round, by request.
- Academic tiles on Home now come from the shared sample model (attendance, next class); the numbers are still sample data.
- "Shortlisted students only" is a label on the update; the prototype does not yet filter who sees it.
- Profile photo upload and the drawn-signature pad still need a hand test.
