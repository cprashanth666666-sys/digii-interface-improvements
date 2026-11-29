# Student portal: research guide

The prototype tests whether the ideas *work*. It cannot tell us whether they are the *right* ideas. This guide covers the three research items the plan lists but software cannot do: a review of the live student side of Digii (ADD-01), interviews (ADD-02) and usability tests (Sprint 6).

Prototype to use: `prototypes/help-centre-app/dist/index.html` (run `node prototypes/help-centre-app/build.mjs` first). All data in it is sample data.

## 1. Review of the live student portal (ADD-01)
Our interface review used an administrator account. Repeat the review with a **student** account that a student volunteers to use themselves; do not ask anyone for their password.

For each area, the student shows you where it lives today and you note the clicks and problems:

| Area | Task to ask for | Note |
|---|---|---|
| Timetable | "Show me tomorrow's classes." | Clicks, does it show room changes, holidays |
| Attendance | "Which course are you closest to the 85% limit in?" | Can they tell at all |
| Results | "Show me how your Corporate Finance grade was made up." | Are components and weights visible |
| Notices | "What did the college announce this week?" | Where, how much noise |
| Mess | "Where and when is dinner tonight?" | Is there an official source |
| Outpass | "How would you go out this evening?" | Steps, who approves, how long |
| Feedback | "When did you last give course feedback?" | Ratings, window, anonymity |

Take screenshots only of the student's own screen, with their permission, and blur names, roll numbers and marks before sharing.

## 2. Interviews (ADD-02)
Talk to 5–6 second-year students, 5–6 first-year students, 2–3 faculty, the hostel warden, a mess committee member and a security supervisor. 20–30 minutes each. Ask about the last real time, not opinions in general.

**Students**
1. Tell me about the last time a class moved or was cancelled. How did you find out? How late?
2. Walk me through the last time you went out of campus. What did you have to do?
3. How do you know where you stand on attendance? Has it ever surprised you?
4. The last time a mark looked wrong to you, what did you do? What happened?
5. Which messages from the college do you ignore? Which ones do you wish you had not missed?
6. When did you last fill course feedback? Did you say what you really thought? Why or why not?

**Faculty**
1. When you reschedule a class, how do you tell students? How many still turn up at the old time?
2. How do you handle a request to recheck marks today?
3. What would make course feedback useful to you? What would make you distrust it?

**Warden and security**
1. How does an outpass work today, start to finish? Where does it slow down?
2. If outpasses became "inform, not ask" for day outings, what would worry you? What would you need to see?
3. How do you know who is out right now, and who is late?

**Mess committee**
1. How do students learn about a change in mess timing or a special meal?

## 3. Usability test of the prototype
5 students, one at a time, on their own phone (open the built page). Say: "We are testing the design, not you. Think aloud." Do not help unless they are stuck for a minute.

| # | Task | Success means |
|---|---|---|
| 1 | Find when and where your next class is. | Reads it from Home or Timetable within 30 s |
| 2 | Find out how many classes you must attend to get back to 85% in Consumer Behaviour. | Says "7" |
| 3 | Find out where dinner is served tonight. | Says the venue |
| 4 | Check how your Corporate Finance total was worked out, and raise a query on the mid-term. | Opens the breakdown, sends a query |
| 5 | Give feedback for Investment Analysis and Portfolio Management. | Submits with all ratings |
| 6 | Book a pass to go out at 4 pm and be back by 8:30 pm. | Gets a pass code |
| 7 | Stop seeing News posts on Home. | Unticks News |
| 8 | Find anything about Wi-Fi using search. | Uses the search bar |

Record time on task, errors, and the student's words. After the tasks ask: "What was the hardest part?" and "What would you change first?"

## 4. What to do with the findings
Add each finding to `PRD.md` with evidence (a quote, a count, a screenshot), and change a provisional decision (D1–D6) only with the owner's sign-off: D1 the warden and Dean of Students, D2–D3 the Dean (Academics) and faculty council, D5 the Dean of Students.
