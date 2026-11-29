# Vendor change requests: student portal

What to ask the Digii vendor for, after the provisional decisions are signed off and the research in `docs/research/student-portal-research-guide.md` supports them. Each request points to its PRD requirement and to the working prototype (`prototypes/help-centre-app/`), so the vendor can click through the intended behaviour. Follow `docs/SAFE-CHANGE-PROCESS.md` (Lane B).

**First question for every item:** does Digii already have this module or setting? If yes, the request becomes configuration (Lane A) or a smaller change.

| # | PRD IDs | Request | Acceptance check (from PRD) | Data it needs | Privacy and security notes |
|---|---|---|---|---|---|
| 1 | SRCH-01 | One search across student modules, grouped by module with counts | A query returns grouped results and opens the item | Search index over notices, tickets, timetable, mess, results, outpass | Index only what that student may see; no marks or other students' data in results |
| 2 | HOME-01, HOME-02, ADD-06 | Notice board with categories, named publisher roles, audience targeting, 7-day duplicate guard, student category preferences (Official cannot be hidden), notifications only for urgent posts | Targeted post reaches only its audience; duplicate refused; muting works | Publisher roles, audiences (batch, programme, hostel, course) | Publisher permission tied to Roles & Privileges |
| 3 | TT-01, TT-02 | Faculty move or cancel a class with a reason; only enrolled students are told; holidays labelled with classes hidden | Change reaches enrolled students only; holiday text label | Course–section–student and course–faculty mapping; institute calendar | – |
| 4 | ADD-03 | Attendance per course with the 85% bar and "classes needed / can miss" | Shown per course with the count | Attendance records per session | Student sees only their own |
| 5 | MESS-01, MESS-02 | Mess timetable with venue, announced changes, special events | Every meal shows time and venue; change posted to the notice board | Mess schedule owned by the mess committee or facility team | – |
| 6 | RES-01, RES-02, ADD-05 | Results tab with component weight, marks and weighted marks that add up; release gating; marks query routed to the course faculty | Components sum to total; unpublished hidden; revised mark updates total | Component scheme per course, publish flag, query workflow | Query and revision logged in Audit Logs |
| 7 | FDBK-01–03 | Course feedback with 1–5 ratings, open/close window, one anonymous response per student, results only at 5+ replies, comment sentiment labelled as machine-suggested | Window enforced; one response; hidden under 5 | Feedback forms per course | Store responses without student id; respondent list kept separately; sentiment never used alone in appraisals |
| 8 | OUT-01, OUT-02 | Outpass with gate time slots and seats left, instant day pass that informs warden and guardian, warden approval for overnight, gate scan of exit and return, overdue alert | Full slot refused; day pass instant; overdue flagged | Hostel roster, guardian contact, gate device or app | Guardian SMS via the institution's gateway; location is never tracked, only gate exit and entry |
| 9 | ADD-04 | One "Coming up" list merging assignments, quizzes, projects, fees, feedback forms and outpass returns | Items in due order, each opens its module | Feeds from LMS, fees and the modules above | – |

**Not requested yet:** Messenger "private space" (MSG-01, waits for decision D4), grievance and safety reporting (ADD-07) and the privacy notice (ADD-08), which need owners at the institution first.

**Security items still open from the admin review** (PRD 6.1, SEC-01–07, PRV-01–02) apply to every new student screen too: no tokens readable by scripts, no personal data in `localStorage`, analytics only after consent.
