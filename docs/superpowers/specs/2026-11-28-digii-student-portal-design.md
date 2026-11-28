# Digii Student Portal: ideation, brainstorm and execution plan

**Status:** Draft for approval · **Date:** 2026-11-28 · Nothing in this plan has been built.

## 1. Why
The work so far covers the admin console, a maintenance help centre, student profile and placements. Two handwritten note pages add everyday student needs: finding things, the home page, feedback, timetable, mess, results, messaging and outpass.

**Evidence gap:** the interface review used an administrator account on 2026-11-14. The student side of live Digii has **not** been reviewed. Statements about "today's problem" below come from the notes, not from measurement.

## 2. Features in the notes
IDs are new. Text in the "From the notes" column is a transcription. "My reading" is interpretation to confirm.

| ID | Area | From the notes | My reading | In our prototypes today |
|---|---|---|---|---|
| SRCH-01 | Common search bar | "Mapping, Data Optimization" | One search across the portal, backed by a mapping of data between modules | Module search in the admin prototype and placement search only |
| HOME-01 | Home page | News, official updates, achievements | Three content feeds on Home | Home has a To-do card, sample academic tiles, recent updates |
| HOME-02 | Home page | Notifications and event announcements; "remove spammed messaging" | Official channel with no spam | Cross-portal notifications exist; no event announcements |
| FDBK-01 | Feedback form | "Bring back rating system" | Restore ratings on feedback | Rating exists for fixed maintenance tickets only |
| FDBK-02 | Feedback form | "Dynamic submission time" | Open and close times set per form (confirm) | None |
| FDBK-03 | Feedback form | Automatic sentiment analysis and analytics | Score comments and chart trends | None |
| TT-01 | Timetable | Auto-updation; student and faculty mapping | Changes reach the mapped students and faculty automatically | Admin tile only |
| TT-02 | Timetable | Holiday highlight | Holidays marked in the timetable | Admin tile only |
| MESS-01 | Mess | Consistent timetable and venue | One published menu and timing schedule with venue | Admin tile only |
| MESS-02 | Mess | Special event: timing and place | Announce special meals or events | None |
| RES-01 | Exam results | More transparent scores; show all components | Per-component breakdown | None |
| RES-02 | Exam results | Result in a separate tab | A dedicated Results tab | None |
| MSG-01 | Messenger | "Private space" (the line ends unfinished) | Private messaging; scope unknown | Ticket messages only |
| OUT-01 | Outpass | Given on a "BookMyShow model" | Self-service booking with an instant digital pass | Admin Gate Pass tile only |
| OUT-02 | Outpass | Informatory rather than permission; reduces faculty burden | The student informs; no approval step | None |

The note pages number Timetable **I**, Outpass **III** and Messenger **IV**. No **II** is visible. If these are priority ranks, tell me which area is II. A faint third page (a table with "Black" and "Yellow" columns) shows through the paper and is not included.

## 3. Decisions the institution must make
| # | Question | Why it matters | Proposed default |
|---|---|---|---|
| D1 | Outpass with no approval: does it apply to every student, every duration and every hour? | Hostel safety, guardian expectations, institution policy | Instant pass for day outings within set hours, with guardian and warden informed. Overnight or leave keeps approval. Under-18s keep approval. |
| D2 | Is course feedback anonymous? | Honest ratings depend on it, and so does what analytics may show | Anonymous; faculty see results only when 5 or more replies exist, after grades are released |
| D3 | May software score student comments? | Wrong labels can affect a faculty appraisal | Use scores to sort and summarize only. A person reads comments before any action. Handle mixed Indian-language text. |
| D4 | What does "private space" mean? | Private chat needs moderation, abuse reporting, retention rules | Defer chat. First decide: 1:1 student to faculty, or study groups |
| D5 | Who may post to Home? | This is how spam is removed | Named publisher roles, a category on every post, targeted audiences, student mute for non-mandatory categories |
| D6 | Which system owns timetable, mess and marks data? | Auto-update and search mapping depend on one source | Ask the vendor what Digii modules and exports exist |

## 4. Brainstorm: the current development environment
| What exists | Limit it creates | Proposed change | When |
|---|---|---|---|
| Static HTML prototypes; the workbench is one file of about 121 KB | Eight new areas in one file will be hard to change safely | Split into one file per module with a small build step that produces the single published page | Sprint 1 |
| Page database for saved state | No shared student, course or timetable model | One fake-data model (student, course, enrolment, session, post) reused by all modules. This is the "mapping" in SRCH-01 | Sprint 1 |
| Testing by clicking through in Chrome | Regressions go unnoticed | Playwright smoke tests per scenario plus an axe check | Sprint 1 |
| `.github` has a pull request template; no tests or CI workflow are tracked | The template's checks are manual | Run the tests on each pull request, if the repo is on GitHub | Sprint 2 |
| `DESIGN.md`; the admin prototype uses a different look (UX finding U10) | Two visual systems | New screens follow `DESIGN.md` | Always |
| Three-pane demo view; mobile untested (U6) | Students mostly use phones (UX review judgement) | Design at 375px first, with a bottom tab bar | Sprint 2 |
| No sign-in and no server | Roles, privacy and anonymity cannot be proven | Keep for prototypes; list them as vendor requirements | Vendor |
| PRD covers admin; its non-goals exclude new features | These features are out of PRD scope | Add a student portal PRD section and revise the non-goals | Sprint 1 |

## 5. Approaches
| Option | What it is | Trade-off |
|---|---|---|
| **A (recommended)** | Grow the existing workbench into a student portal shell | Reuses roles, notifications, theme and saved state. Needs the file split first |
| B | A new student-only, mobile-first prototype | Clean start, but rebuilds the shell and splits the demo in two |
| C | Requirements and wireframes only, then vendor change requests | Fastest, but nothing to put in front of students |

## 6. Additional developments I propose
These are my suggestions. None is in the notes, and Digii may already offer some of them, so check the live student portal first.

**Essential**
| ID | Development | Reason |
|---|---|---|
| ADD-01 | Student portal review (UX, accessibility, mobile) with a student login | Closes the evidence gap |
| ADD-02 | Interviews or a short survey with students, faculty and wardens | Tests the note ideas before building |
| ADD-03 | Attendance by subject with a shortfall warning | A student needs warning before it affects exam eligibility |
| ADD-04 | One deadlines view: assignments, quizzes, fees, forms | Extends the existing To-do card |
| ADD-05 | Re-evaluation or marks query from the Results tab | Transparent marks need a way to dispute them |
| ADD-06 | Notification preferences with urgent and normal levels | Makes spam removal last |
| ADD-07 | Private, tracked grievance and safety reporting, with emergency contacts | Sensitive issues need a separate route from maintenance tickets |
| ADD-08 | Privacy and consent: what is collected, who sees it, how long it stays | Needed for feedback, messaging and outpass logs |
| ADD-09 | Accessibility and 375px as acceptance checks on every feature | The admin review found large accessibility gaps |

**Useful later:** fee dues and receipts, leave and on-duty requests, certificate requests, calendar export, offline timetable, library dues.

## 7. Execution plan: 20 Oct to 30 Nov 2026
Six one-week sprints, Tuesday to Monday. **This draft was written on 28 Nov, so five of the six windows had already ended.** "Planned scope" is how the work divides across the window. It is not a record of work done. The last column shows what the repository records.

| Sprint | Dates | Planned scope | Done when | Recorded in the repo (as of 28 Nov) |
|---|---|---|---|---|
| 1 Discover and set up | 20 – 26 Oct | ADD-01, ADD-02, decisions D1–D6, PRD section, data model, file split, tests | Decisions recorded; existing scenarios pass as tests | No commits |
| 2 Home and navigation | 27 Oct – 2 Nov | HOME-01, HOME-02, ADD-06, SRCH-01 (first version), mobile shell | Only target students see a post; search finds a post and a ticket; usable at 375px | No commits |
| 3 Daily academics | 3 – 9 Nov | TT-01, TT-02, MESS-01, MESS-02, search over both | A timetable change reaches mapped students; holidays are labelled in text, not colour alone | No commits |
| 4 Results and feedback | 10 – 16 Nov | RES-01, RES-02, ADD-05, FDBK-01, FDBK-02 | Components add up to the total; a closed form rejects submissions; a marks query can be answered | Different work: interface review, PRD, admin console, help centre, profile and placements (commits on 14 and 16 Nov). This scope is not built |
| 5 Outpass | 17 – 23 Nov | OUT-01, OUT-02 as decided in D1 | Book, get pass, guard verifies, return logged, overdue flagged | No commits |
| 6 Analytics and handover | 24 – 30 Nov | FDBK-03, ADD-03, ADD-04, usability tests, ADD-09 audit, vendor change requests | Small groups hidden in analytics; findings logged; vendor pack ready | This draft plan (28 Nov, not committed). Scope not built |

**Built on 28 Nov 2026** (branch `feat/student-portal`, 50 automated tests): all six sprints' software scope is prototyped. Not done: ADD-01 and ADD-02 research and the usability tests (guide in `docs/research/student-portal-research-guide.md`), ADD-07, ADD-08, MSG-01. Sample data now follows XIME Bangalore's PGDM (see PRD 6.10, D6). The research windows in the table above were not carried out.

**Capacity:** the features in these sprints are not built, and 28 to 30 Nov is too short to build, test and hand over all of them. Anything unfinished on 30 Nov needs a new date.

**Not scheduled:** MSG-01 waits for D4. ADD-07 and ADD-08 need institution owners; D1–D3 cover the privacy rules for feedback and outpass. The earlier open UX findings (W6–W11, U3–U5, U8–U10) stay in the backlog; U6 is covered by Sprint 2.

**Dependencies:** Sprint 4 feedback needs D2; Sprint 5 needs D1; Sprint 6 analytics needs D2 and D3. Sprints 2 and 3 need the Sprint 1 data model. Production work depends on the vendor (Lane B).

## 8. Not doing
- No changes to live Digii, and no real student data.
- No chat build until D4 is answered.
- No automated decisions about people from sentiment scores.
