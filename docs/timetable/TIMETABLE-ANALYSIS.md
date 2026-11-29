# Term 5 timetable: analysis and design

**Source:** screenshot of "D3 & BA Sec T5 Timetable: All Sections" (shared 2026-11-29), transcribed by hand into [timetable-term5.json](../../prototypes/help-centre-app/data/timetable-term5.json).
**Checked by script:** every cell resolves to a course and group in the legend; minutes per course; faculty and room double-bookings; which electives clash.

## 1. How the timetable is organised
| Part | What it is |
|---|---|
| Time slots | Weekdays: 08:00–09:00, 09:00–10:10, 10:25–11:35, 11:45–12:55, 14:00–15:10, 15:20–16:30, 16:35–17:45, 17:50–19:00. Saturdays: 08:00–09:10, 09:15–10:25, 10:30–11:40, 11:45–12:55, 13:30–17:00 |
| Sections A–D | Share every elective block. Only **International Business (IB)** is taught per section (Mon 16:35, Tue 10:25, Wed 14:00), each with its own faculty and room |
| Section BA (PGDM BA) | Own courses: DE&BDA, C&IOT, Capstone Project. BA students can join electives in the blocks that run down to the BA row |
| Streams 1–9 | Elective time blocks. A block lists every course or group meeting then, e.g. "Stream 8: APD G2; VA & AIS G2" |
| Groups | B2B, VA&AI (G1–G3), BM&IMC, FRM, MA, APD (G1–G2) are split into groups that meet at different times |
| Common periods | Placement talks and club activities (Wed and Thu 15:15–17:15), research and club activities (Wed and Thu 17:20–18:30), Saturday afternoon AI for Marketing and placement talks |
| Saturdays | 1st/3rd/5th and 2nd/4th Saturdays have the same timetable |

## 2. What the script found
- **20 courses:** 17 electives, IB, and 3 PGDM BA courses, giving 24 elective units once groups are counted.
- **Hours:** most units meet **3.5 hours a week** (3 × 70 minutes). More: APD G2 4.5 h (the extra Monday 08:00 hour), BM&IMC G1 4.7 h, C&BM 4.7 h (twice on Friday), MA G2 4.7 h (a Monday double), C&IOT 5.8 h. Saturday is counted once a week here.
- **No faculty or room double-bookings.** For example, Dr. NMK Bhatta's DT and APD G2, and Mr. Briti Deb's VA&AI G2 and G3, never overlap.
- **29 clashing pairs of electives**, which students can't take together, for example ERP with MA G1, DT with MA G2, and C&BM with M&A. The full list is reproducible with the script. Up to 10 electives can be taken without a clash.
- **Free slots that every section shares**, used for "move to the next free slot": Monday 17:50, Tuesday 08:00, Wednesday 08:00 and 17:50, Thursday 08:00, Friday 08:00 and 17:50, plus any slot freed by a cancellation. Lunch (12:55–14:00) and after 19:00 are never offered.

## 3. Cells to check (unsure)
1. **Mon 08:00–09:00 "APD G2":** read as an extra APD G2 hour before the Stream 8 block.
2. **Thu 15:15–17:15:** confirmed by the team: an extended MA G1 and ERP class; everyone else has placement talks and club activities.
3. **Tue 14:00 Stream 3 block** seems to cover the BA row too.
4. **Wed 15:15 placement talks:** do they include Section BA?
5. **Saturday 13:30–17:00 "Stream 5 AI MKT / Placement Talks":** read as AI for Marketing (AIM), then placement talks.

## 4. Design for the personalised timetable
**Who you are.** Each student's record holds a section (A–D or BA) and electives with their group, e.g. Section B; B2B G2, BM&IMC G1, FRM G1, MA G1, AIM, VA&AI G1. That set is checked to be clash-free.

**My timetable** shows only that student's periods:
- their section's IB periods (or BA courses);
- the blocks containing their electives, showing just their own course;
- common periods.

**Tap a period** to open a popup with: course full name and code, group, faculty, room (including notes such as "APD G1 Tuesday in G1"), the stream, and what changed and why.

**Changes the student sees:**

| Change | How it shows |
|---|---|
| Moved | "Moved" tag at the new time, struck through at the old time |
| Cancelled | Struck through with the reason |
| Added | "New" tag |

Every change sends a notification to the students in that course and group only, and appears under "Changes this week".

**Faculty reschedule:**
1. Faculty pick one of their periods and choose "Move to next free slot".
2. The portal suggests the next 3 slots that meet all of these:
   - every section is free in the master grid (so no enrolled student can clash);
   - the faculty member is free;
   - the room is free (or another room is suggested);
   - it is not a holiday, Sunday or the lunch break.
3. One tap confirms. Moving to any other time is still possible, but a clash is refused.

**Add a session:** the same slot picker, for an extra class or make-up session. It is marked "New" for that group.

## 5. Decisions needed
1. Should attendance, results, feedback, search and deadlines switch to these electives, so every tab shows the same courses?
2. Should the public website show the real faculty names from the timetable, or stand-in names?
