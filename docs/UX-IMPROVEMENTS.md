# Design critique: Digii Help Centre workbench (v0.5.0)

**What it is:** A clickable prototype of three campus portals (Student, Faculty approver, Maintenance admin) plus placements, at the [workbench](https://claude.ai/artifact/RnJWcs9cTRKsJ6SLPdH5sp). Source: `prototypes/help-centre-app/index.html`.
**Stage:** Late exploration. The flows work end to end, so this review is about friction, wording and structure, not missing features.
**Basis:** Behaviour observed while building and clicking through it in Chrome on 2026-11-14 and 2026-11-16, plus a read of the code. Mobile width was **not** tested, so the mobile findings are risks, not observations.

Severity: **High** = blocks or misleads people on a core task. **Medium** = adds steps or confusion. **Low** = polish.

---

## Overall impression
The core idea is clear and it holds together: every complaint has one journey that all three roles see, with the current step always naming who it's waiting on. The biggest opportunity is **fewer steps to the next action**. Today the thing a person needs to do sits at the bottom of a long page or three screens deep.

---

## 1. Workflow findings

| # | Finding (what happens today) | Severity | Recommendation |
|---|---|---|---|
| W1 | **Accepting and scheduling are separate, so the status can contradict the visit.** In testing, maintenance offered times and the student confirmed a visit, but the ticket still said *Assigned · Team accepts the job · Waiting on you*. | High | Merge them into one **"Accept and schedule"** step: accepting means choosing an ETA *or* offering times, and a student confirming a time moves the ticket to *Visit booked*. |
| W2 | **Status words are system words.** Students see *Assigned*, *Accepted* and *In progress*, which mean little to them and differ only internally. | High | Student-facing labels: *Sent to maintenance → Visit booked → Being fixed → Fixed, please check → Closed*. Keep the detailed states for staff. |
| W3 | **A student's to-dos are 3–4 clicks deep.** To confirm a visit time: Home → Maintenance → My tickets → ticket → scroll to the time picker. | High | A **"To do" card at the top of Home** listing each pending action with its button inline (*Choose a time*, *Confirm it's fixed*, *Answer Dr. Iyer*). |
| W4 | **Placement updates are not linked to the people they concern.** Changing a student's interview round does not tell that student; "Shortlisted students only" is only a label, so everyone sees it. | High | When a record changes, notify **that student**. Build real audiences (shortlist per company drive) so a shortlisted update reaches only the shortlist. |
| W5 | **Students can't respond to placement updates.** An interview notice has no "I'll attend / I can't attend", so the office can't see who is coming. | Medium | Add an RSVP on interview updates and show attendance counts on the faculty side. |
| W6 | **The visit day has no follow-through.** Nothing happens at the booked time: no reminder, no "technician on the way", no missed-visit path. | Medium | Reminder to the student the evening before. A technician **check-in** that starts work. A **"No one was in the room"** option that re-offers times. |
| W7 | **Approvals have no time limit.** A request can wait on one approver indefinitely, and there is no backup approver. | Medium | Show how long it has waited. Escalate to a second approver (HoD) after a set time (for example 24 working hours). Allow bulk approval of low-cost items. |
| W8 | **"Closes when fixed" removes the student's check entirely.** | Medium | Close automatically **72 hours** after *Fixed* if the student does nothing, with one reminder, and let them reopen within 7 days. |
| W9 | **Some notifications are noise and none show time or read state.** For example, Faculty get "changed their display name", which needs no action. | Medium | Notify only when someone must act or something they're waiting for changed. Show a time on each item, unread dots, and **Mark all read**. |
| W10 | **The duplicate check only matches the exact category and place.** "Tap leaking" filed under Cleanliness, or in the room next door, is not caught. | Low | Also match on similar words in the description within the same building, and show "Possibly the same as…" rather than blocking. |
| W11 | **A display-name change has no audit trail.** | Low | Keep the registered name visible to staff beside the display name, and log changes. |

## 2. Ease-of-use (UI/UX) findings

| # | Finding | Severity | Recommendation |
|---|---|---|---|
| U1 | **The main action sits below the history.** On a ticket detail, *What you can do* comes after the whole journey; on longer tickets it needs a lot of scrolling (seen repeatedly in testing). | High | Put the **one primary action in a sticky bar** at the bottom of the ticket (*Confirm this time*, *Approve*, *Mark as fixed*). Show the journey collapsed to its last 3 steps with "Show all". |
| U2 | **Editing a placement record means scrolling away from the row.** *Edit* fills a form below the whole table. | High | Edit **in place**: expand the row, or open a side panel next to the table. Save and Cancel stay next to the record. |
| U3 | **The admin ticket page is a long stack of boxes:** schedule, actions, quote, hold, messages and notes, all open at once. | Medium | Group into tabs inside the ticket (**Overview · Schedule · Messages · Staff notes**) and show only the actions valid for the current status. |
| U4 | **Two scrollbars in the three-pane view.** Each pane scrolls inside a scrolling page, which made reaching buttons awkward during testing. | Medium | In the three-pane view, fix the page height and let only the panes scroll (or the reverse). Never both. |
| U5 | **The request form is one long page.** Category, place, urgency, description, availability and photo all show at once. | Medium | Keep one page, but order it as people think: *What* (category, description) → *Where and when* (place, availability) → *Extras* (photo, urgency). Keep **Submit** sticky. |
| U6 | **Mobile is untested.** Students will mostly use phones; the three-pane view is a demo device, not the product. | Medium | Run a 375px pass on the Student portal first: bottom tab bar (Home, Maintenance, Placements, Profile), full-width buttons, the sticky action bar from U1. |
| U7 | **Visit times are a flat list of 8 buttons.** | Low | Group by day (*Tue 17 Nov: 9:00 · 13:00 · 17:30*) and pin the times that match the student's availability first. |
| U8 | **Ticket titles are cut off mid-word**, for example "…and the sink dra…", because the title is the first 60 characters of the description. | Low | Ask for a short title (placeholder "e.g. Leaking tap"), or cut at a word boundary. |
| U9 | **Loading states are plain text** ("Loading placement updates…"). DESIGN.md asks for skeleton rows. | Low | Skeleton rows the height of real rows. |
| U10 | **Two visual systems across the prototypes.** The Admin Console prototype uses Inter and a red header; the workbench uses DESIGN.md (Geist, light header). | Low | Move the Admin Console prototype onto DESIGN.md. |

## 3. Visual hierarchy
- **What draws the eye first:** the red **Raise a complaint / Raise a request** button on the student side, which is right for a new user. For a returning student with a pending action, though, it competes with the thing they actually need to do (see W3, U1).
- **Reading flow:** header → tabs → content works. On ticket detail the order should be *status and next step → action → history*. Today it is *facts → history → action*.
- **Emphasis:** the pulsing current step is the strongest signal on a ticket and it works. Keep the pulse for the student's own "waiting on you" steps only, so it means "your turn".

## 4. Consistency
| Element | Issue | Recommendation |
|---|---|---|
| Status names | Staff and student see the same internal labels | Two vocabularies over one state model (W2) |
| Back links | "← Maintenance", "← My tickets" and "← Back to list" depending on the screen | One rule: the back link names where it goes |
| Count tiles | Some are buttons that filter (Maintenance, Placements), some are plain numbers (student Maintenance dashboard) | Make all count tiles filter, or style the plain ones differently |
| Buttons in panels | Primary buttons stretch full width in some boxes and not in others | Fixed rule: full width on phone, content width on desktop |

## 5. Accessibility
- **Colour contrast:** text and status colours were chosen to pass 4.5:1 on their surfaces (DESIGN.md), and every status also has a text label. *Not machine-checked yet:* run axe on the published page.
- **Touch targets:** most controls are 44px. The portal switch buttons, tags, the inbox "View" links and some chips are **36–40px**. Raise them to 44px.
- **Live updates:** placement updates and ticket changes arrive silently for screen-reader users; only pop-up messages are announced. Add a polite live region that announces "New placement update from Deloitte USI".
- **Images:** uploaded photos have alt text; the signature image has alt text.

## 6. What works well
- **One journey, three viewpoints.** Every role sees the same timeline, and the current step always names who it's waiting on. This directly fixes the original "nobody knows where my complaint is" problem.
- **Rules instead of blanket approval.** Only furniture, room changes and quotes go to faculty, which keeps the approver's queue short.
- **Validation is inline and specific** (for example "Describe the problem in at least 10 characters").
- **Live placement updates feel real.** A record change reached the student pane without a reload.
- **Availability-aware scheduling.** The slot picker flags times that match the student's availability.

## Status (2026-11-16)
Priorities 1–3 are built into the workbench (CHANGELOG 0.6.0) and were clicked through in Chrome: W1, W2, W3, W4, W5, U1, U2 and U7 (slots grouped by day) are done. Priorities 4 and 5 and the remaining findings are open.

## 7. Priority recommendations
1. **One "Accept and schedule" step plus plain student status words** (W1, W2). This removes the contradictory status we saw in testing and makes the journey readable to students.
2. **Action first: a sticky primary-action bar on tickets, and a "To do" card on student Home** (U1, W3). This cuts the visit-confirmation path from about 4 clicks plus scrolling to 1.
3. **Placements that reach the right people:** in-place editing, notifying the affected student, real shortlists, and an RSVP for interviews (U2, W4, W5).
4. **A mobile pass on the Student portal at 375px** (U6), since that is where students will actually use it.
5. **Visit-day follow-through and approval time limits** (W6, W7), to close the two places where a ticket can stall with nobody responsible.
