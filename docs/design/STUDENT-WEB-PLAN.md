# Student Web Plan: XIME Digii Campus

Status: **Designed in Figma (P1–P3 approved, 2026-11-29).** The Figma file is a private file in the owner's Figma team. Ask the owner for access.
Scope: a student-facing web layer for the Digii Campus prototype. It uses sample data only and is not an official XIME or Digii site.
Builds on: [DESIGN.md](DESIGN.md) (base design system), [PRD.md](../../PRD.md) sections 6.7–6.10, and the [student portal plan](../superpowers/specs/2026-11-28-digii-student-portal-design.md). Trend source: Figma, "Top Web design trends for 2026" (figma.com/resource-library/web-design-trends).

---

## 1. Purpose and scope

Students now find timetables, deadlines, notices, hostel issues and placement news in different places (PRD 6.10). This plan designs one place a PGDM student opens every morning and is glad to open. It should be quick to read, calm when something is broken, and lively where campus life happens.

**In scope:** Today (home), Timetable, Help Centre, Events & Clubs, Placements, Profile, the command palette, the Ask Digii assistant, and the light/dark theme switch.
**Out of scope:** a marketing landing page, login and sign-up, the faculty, maintenance and admin portals, and any change to the Help Centre interaction choices in PRD 6.7 (the decision panel stays removed).
**Every screen** shows the banner "Prototype — not an official XIME site. Sample data only."

---

## 2. Personas and jobs to be done

All names are invented for the prototype.

| Persona | Context | Top 3 jobs to be done |
|---|---|---|
| **Riya, first-year (Term 1)** | New to campus and the residential routine. Checks her phone between classes. | 1. Know where today's next class is and when it starts (TT-03, TT-04). 2. Understand mess timings and outpass rules without asking seniors (MESS-01, OUT-01, OUT-02). 3. Report a broken fan and see who has it and when it will be fixed (HELP-01, HELP-06). |
| **Arjun, final-year, placement-focused (Term 5)** | Interview season. Anxious about missing an update. Uses a laptop in the library. | 1. See his own placement status and next round at a glance (PLC-04). 2. Catch live interview updates the moment they are posted, without notice spam (PLC-02, ADD-06). 3. Never miss an assignment, fee or feedback deadline while preparing (ADD-04). |
| **Meera, club lead** | Runs the Finance Club. Posts events and wants people to show up. | 1. Publish an event to the right audience without being flagged as spam (HOME-02). 2. See how many people checked in. 3. Keep the club page current so first-years can find and join it. |

---

## 3. Information architecture and site map

**Primary navigation** (5 items, the same on every screen size):
Today · Timetable · Help · Campus · Me

- Desktop (1440) and tablet (768): a left rail with icons and text labels.
- Mobile (375): a bottom dock with the same 5 items, each with an icon and a text label.

**Global tools** (always reachable): the command palette (SRCH-01), the Ask Digii launcher, the bell and inbox (HELP-09), and the **theme switch** (Light / Dark / System) in the header.

```
Today (home)
├── Hero: greeting + the day in one line ("3 classes, 1 deadline, Finance Club at 6")
├── Bento: Next class (TT-03, TT-04)
├── Bento: Due soon (ADD-04)
├── Bento: Announcements, filter by category (HOME-01, ADD-06)
├── Bento: Events today (HOME-02, MESS-02)
└── Bento: My open ticket and its current checkpoint (HELP-06)
Timetable
├── Week grid like the master sheet (TT-03); list view below 768px
├── Period detail popup (TT-04)
└── Changes marked Moved / Cancelled / New, holidays labelled (TT-01, TT-02)
Help
├── Raise a request (HELP-01, HELP-02 duplicate guard)
├── My requests: list + journey timeline (HELP-06, HELP-07, HELP-08)
└── Inbox / New for you (HELP-09)
Campus
├── Events: list and detail, check-in (HOME-02, MESS-02)
└── Clubs: directory, club page, badges
Me
├── Profile: display name, photo, completion meter (PROF-01, PROF-02)
├── Placements: my status, company, role, next round; live updates (PLC-02, PLC-04)
├── Results and attendance links (RES-01, RES-02, ADD-03)
└── Settings: theme, notification preferences (ADD-06)
Overlays: Command palette (SRCH-01) · Ask Digii panel · Theme switch
```

---

## 4. Trend to feature mapping

Eight of the 13 trends on the Figma page are used, plus its AI chatbot trend. Each is cut down to what a daily-use portal can carry.

| Trend | Feature | Screen | Why a student wants it | Risk | Mitigation |
|---|---|---|---|---|---|
| Bold typography | Oversized "Today" headline with small inline SVG chips at type height (clock, room, calendar) | Today hero only | Orientation in one glance | Line overflow at 375px; shouting | `clamp()` size, at most 2 lines at 375px, text wraps rather than shrinks; display size used once per screen |
| Vibrant palette | **Lagoon** teal, used only on event and club surfaces | Campus, Today "Events" tile | Campus life feels social, not administrative | Confused with a status colour or a button | Never on buttons, links or status. CTAs stay Signal Red; status keeps its tints and text labels |
| Experimental navigation, kept usable | Command palette (Ctrl+K or "/") and a 5-item bottom dock | Global | Jump anywhere in two keystrokes; thumb-reach on phones | Hidden features nobody finds | A visible search field opens the palette; dock items always show text labels |
| Motion design | 160–220 ms press, hover and open transitions; one scroll-reveal on Campus events | Global, Campus | The interface feels responsive and alive | Motion sickness, jank, slowness | Transform and opacity only. Every motion has a `prefers-reduced-motion` variant (opacity only or none) |
| Gamified design (ethical) | Profile completion meter, event check-in streak, club badges | Me, Campus | A reward for joining in | Pressure and shame; dark patterns | Never gamify attendance, grades or fees. No loss messages ("You'll lose your streak"). Streaks can be hidden |
| Dark mode, with both options | Full light and dark variable sets and a Light / Dark / System switch | Global header; Me › Settings | Late-night study; personal choice | Contrast drops in dark; the switch is hard to find | Every colour pair is measured in both modes (section 5.2); the switch is always visible in the header |
| Accessible and sustainable design | WCAG 2.2 AA, full keyboard flow, SVG illustration instead of photos, lean pages | Global | Works for everyone and loads fast on hostel Wi-Fi | Accessibility treated as a later fix | It is part of the per-frame checklist (section 8) |
| AI chatbot | **Ask Digii** launcher that answers from notices, timetable and rules, and offers "Raise a request" | Global | One place to ask "is the mess open?" | Invented answers about rules | Every answer cites its source notice; "Raise a request" is always offered; the panel says it is an assistant |

**Rejected trends**
- **Neumorphism:** soft low-contrast edges fail the 3:1 rule for controls.
- **Collage:** layered cut-outs overlap text and break the no-overlap rule.
- **Neo-brutalism:** raw layouts work against the calm Help Centre tone.
- **Maximalism:** dense layered visuals hurt scanning in a daily tool.
- **3D/WebGL and retrofuturism:** heavy pages with little value for daily tasks.

---

## 5. Student Web design system

This layer inherits everything in DESIGN.md. It adds only what is listed here. If a rule conflicts with DESIGN.md, DESIGN.md wins until the owner approves a change.

### 5.1 Visual theme and atmosphere
The Student Web layer is a bright, well-organised morning noticeboard. It is quiet where the work happens (timetable, requests, results) and warmer where people meet (events, clubs). It is confident without shouting.

- **Density 5, "Daily App Balanced":** bento tiles on Today, hairline-divided lists everywhere else.
- **Variance 6, "Offset Asymmetric":** a left-aligned hero and an uneven bento grid (one 2×2 tile, the rest 1×1 and 2×1). No centred hero and no row of three equal cards.
- **Motion 5, "Fluid CSS":** livelier than the Help Centre's 3, still restrained. The only looping motion is the existing pulse on the current checkpoint.

### 5.2 Colour palette and roles

Signal Red stays the **single CTA accent**. Lagoon is a **surface colour for social content**, not a second CTA accent. This keeps the "maximum one accent" rule from DESIGN.md and the Stitch skill.

Contrast ratios use the WCAG 2.x relative-luminance formula.

| Role | Light | Dark | Measured contrast |
|---|---|---|---|
| **Canvas** (page background) | Canvas Mist #FAFAFA | Night Canvas #111113 | — |
| **Surface** (panels, rows, inputs) | Pure Surface #FFFFFF | Night Surface #18181B | — |
| **Ink** (primary text) | Charcoal Ink #18181B | Paper Ink #F4F4F5 | Dark: 16.12 on surface, 17.16 on canvas |
| **Muted** (metadata, timestamps) | Muted Steel #71717A | Soft Steel #A1A1AA | Light: 4.83 on surface, 4.63 on canvas. Dark: 6.91 on surface, 7.36 on canvas |
| **Signal Red** (primary button fill, active tab, focus ring) | #B42318 | Fill #B42318; red text and focus ring #F97066 | White on #B42318: 6.57. #B42318 on white: 6.57. #F97066 on #18181B: 6.36; on #111113: 6.77 |
| **Lagoon** (event and club surfaces only) | #0F766E | #2DD4BF | Light: 5.47 on #FFFFFF, 5.24 on #FAFAFA, white text on Lagoon 5.47. Dark: 9.52 on #18181B, 10.13 on #111113, #18181B text on #2DD4BF 9.52 |
| **Lagoon Wash** (event tile background) | #CCFBF1 with Lagoon Ink #115E59 text | Night Lagoon #0B2B28 with #2DD4BF text | Light: 6.73. Dark: 8.11 |
| **Input border** (needs 3:1) | #71717A | #71717A | Light: 4.83. Dark: 3.67 |
| **Divider** (decorative only) | Whisper Border #E4E4E7 | #3F3F46 | Decorative. Dark is 1.70, so never use it as an input or control edge |

- **Status tints** in light mode are unchanged from DESIGN.md. Dark mode (text on tint): Working #93C5FD on #172A45 (8.01), Waiting #FCD34D on #3A2A0A (9.61), Done #86EFAC on #12301D (10.20).
- **Subtle fill and strong text:** #F4F4F5 and #3F3F46 in light, #27272A and #D4D4D8 in dark.
- **Scrim** behind overlays: #18181B in light and #0B0B0D in dark, both at 60% opacity.
- **Banned:** pure black #000000, neon glows, purple-blue "AI" gradients, gradient text on headlines, Lagoon on any button or status.

### 5.3 Typography rules

**Geist** for display and UI, **Geist Mono** for IDs, times, room codes and amounts. On web the base size is 16px.

| Style | Size / line-height | Weight, tracking | Use |
|---|---|---|---|
| Display | clamp(36px, 8vw, 72px) / 1.05 | 700, -0.03em | Today hero only, at most 2 lines at 375px |
| H1 | 32px / 1.2 | 700, -0.02em | Page titles |
| H2 | 24px / 1.25 | 600, -0.01em | Section titles |
| H3 | 18px / 1.35 | 600 | Tile and card titles |
| Body | 16px / 1.55 | 400 | All reading text, max 65 characters per line |
| Small | 14px / 1.5 | 500 | Metadata and labels only, never body text |
| Mono | 14px / 1.5 | 500 | HC-1041, 10:25, ₹4,500, G1 |

**Banned:** Inter, any serif, and type below 14px.

### 5.4 Spacing and radius
- **Spacing:** a 4px scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Mobile side gutter 16px; tablet 24px; desktop content max-width 1280px.
- **Radius:** controls 8px, tiles and cards 16px, chips and pills fully rounded.

### 5.5 Component stylings
- **Buttons:** 44px minimum height, 8px radius, flat. Primary is a Signal Red fill with white text. Secondary is the surface colour with an input border. Pressed moves down 1px. No glows.
- **Chips:** 44px tall, pill radius. This is taller than the Help Centre's 40px so every frame passes the 44px check. Selected is an Ink fill with inverse text and `aria-pressed="true"`.
- **Status pill:** unchanged from DESIGN.md. It always has a text label.
- **Bento tile:** surface colour, 16px radius, 1px divider border, 20px padding. The title is H3. Content is auto-layout with hug height, so a tile grows with its text and never clips.
- **Event tile:** Lagoon Wash background, Lagoon Ink title, date and time in mono. A check-in button uses the secondary style, never Lagoon.
- **Nav dock (mobile):** 5 items, each at least 64×56px, with an icon and a 14px/600 label. The active item gets an Ink label and a 3px Signal Red bar above it.
- **Command palette:** a modal 640px wide on desktop and full-screen sheet on mobile. It has a search field, grouped results with counts (SRCH-01) and an action group ("Switch to dark mode", "Raise a request"). Esc closes it and focus returns to where it was.
- **Ask Digii launcher:** a labelled 48px button ("Ask Digii") at bottom right on desktop and in the header on mobile, never covering the dock. The panel lists answers with source links and a fixed "Raise a request" button.
- **Theme switch:** a 3-option segmented control: **Light · Dark · System**. It is a radio group with text labels and sun, moon and monitor icons, never icons alone. Each segment is at least 44×44px. The selected segment has an Ink fill with inverse text. The default is System, which follows `prefers-color-scheme`. The user's choice is remembered for later visits. Switching changes only colour variables and never re-flows the layout. The change is a 160ms cross-fade, or instant under reduced motion. It is also in the command palette. In Figma it is one component with Light, Dark and System variants, bound to the variable collection's Light and Dark modes.
- **Loading:** skeleton blocks the same size as the content. No spinners.
- **Empty states:** one line saying what will appear and one action, for example "No requests yet. Raise a request".
- **Gamification parts:** the completion meter is a bar with a text value ("Profile 4 of 6 done"). A streak is a number and a label ("3 events in a row"). A badge is an SVG with a text name. None of them use a fake round number.

### 5.6 Layout principles
- A 12-column grid at 1440px, 8 columns at 768px, 4 columns at 375px.
- Every multi-column layout collapses to one column below 768px.
- Today bento at 1440px: Next class (6 columns, 2 rows), Due soon (6×1), Announcements (4×1), Events (4×1), My request (4×1).
- No absolute-positioned stacking and no overlap. Every element has its own space.
- Full-height areas use `min-height: 100dvh`.
- Auto-layout everywhere in Figma. Text layers use **hug** height and **fill** width, never a fixed height.

### 5.7 Motion and interaction
- Press, hover and open: 160–220 ms, `cubic-bezier(.2,.8,.2,1)`, transform and opacity only.
- One scroll-reveal: Campus event cards fade up 8px in a 40ms stagger, at most 6 cards.
- The theme cross-fade is 160ms.
- Under `prefers-reduced-motion`, all of these become opacity-only or instant, and the checkpoint pulse stops.

### 5.8 Anti-patterns (banned)
- No emoji, no Inter, no serif, no pure black, no neon or outer glows, no purple-blue gradients, no gradient text.
- No centred hero, no row of three equal cards, no filler like "Scroll to explore" or bouncing chevrons.
- No placeholder names such as "John Doe" or "Acme", and no invented round metrics.
- No clichés such as "Elevate", "Seamless", "Unleash" or "Next-gen".
- No colour-only meaning, no icon-only navigation, no custom cursors, no spinners.
- No real student names, photos or roll numbers.
- No gamified attendance, grades or fees.

---

## 6. Screen list

Every screen is drawn at **375, 768 and 1440 px**, in **light and dark** mode: 6 frames per screen.

| Phase | Screen | Notes | Frames |
|---|---|---|---|
| P1 | Today | Hero and bento. Sample data from the Term 5 timetable (course names and rooms only, no faculty names) | 6 |
| P1 | Command palette (overlay over Today) | Grouped results and actions | 6 |
| P1 | Ask Digii panel (overlay over Today) | Answer with source and "Raise a request" | 6 |
| P2 | Timetable | Week grid at 768 and 1440; list view at 375 (TT-03) | 6 |
| P2 | Period detail popup (overlay over Timetable) | Course, time, room and what changed, with Esc/Close (TT-04); added in the polish pass | 6 |
| P2 | Help Centre: raise a request and journey | The PRD 6.7 choices unchanged | 6 |
| P3 | Campus: events and clubs | Lagoon surfaces, check-in, badges | 6 |
| P3 | Placements | Status, next round, live updates | 6 |
| P3 | Profile and settings | Completion meter, theme switch, notification preferences | 6 |

The nine rows make **60 frames** in Figma. Help Centre has two views, My requests and Raise a request, so it has 12 frames; every other row has 6. All frames sit on one page, "Prototype · all screens", so the prototype links can cross between screens.

---

## 7. Phased delivery

Each phase ends with a stop. The next phase starts only after the owner approves.

- **P1: Home and navigation.** Create the Figma file. Build variables with Light and Dark modes, spacing, radius and type. Build the components: button, chip, status pill, bento tile, event tile, nav dock and rail, command palette, Ask Digii launcher, theme switch. Then build Today, the palette overlay and the Ask Digii overlay. Add a prototype link from the theme switch that flips Today between light and dark.
- **P2: Timetable and Help Centre.** Timetable grid and list views and period detail; Help Centre raise and journey screens.
- **P3: Events, Clubs, Placements and Profile.**

---

## 8. Per-frame readability and overflow checklist

Every frame at every breakpoint, in both modes, must pass all of these. Phase 2 checks them with `get_screenshot` and `get_metadata`, with at most 3 fix rounds per screen.

- [ ] Body text is 16px or more, line-height 1.5 or more, at most 75 characters per line at every width, and at least 45 from 768px up (R8, approved 2026-11-29).
- [ ] Display text is at most 2 lines at 375px.
- [ ] Text contrast is 4.5:1 or more; large text and UI parts are 3:1 or more, in light **and** dark.
- [ ] No text is clipped, overlapping, or truncated without a tooltip.
- [ ] No horizontal scroll at 375px.
- [ ] Long names, IDs and course titles (for example "Data Engineering and Big Data Analytics") wrap or ellipsize deliberately.
- [ ] Every interactive target is 44×44px or larger.
- [ ] The mobile side gutter is 16px or more.
- [ ] Status is never shown by colour alone.
- [ ] The "not official, sample data" banner is present.
- [ ] Only sample data is used.

---

## 9. Open risks

| # | Risk | Plan |
|---|---|---|
| R1 | Lagoon teal next to the Sage "Done" status green could read as a status | Keep Lagoon off any tile that shows a status pill; check in P1 screenshots |
| R2 | Dark-mode status tints were not defined | Resolved: set and measured (section 5.2) |
| R3 | Ask Digii has no real model in the prototype | Show scripted sample answers, each labelled with its source |
| R4 | Figma connector sign-in | Run `whoami` first in P1; stop on an auth error |
| R5 | Changing DESIGN.md tokens | Not done in this plan; the owner must approve any change first |
| R6 | Figma plan limits | Resolved 2026-11-29: after the upgrade to Pro, colour is one "Color" collection with Light and Dark modes. Dark frames use the Dark mode, and the theme switch prototype links each light frame to its dark twin |
| R8 | The 45–75 characters-per-line rule cannot hold at 375px: a 16px line in a tile fits about 29–38 characters. The Ask Digii panel (420px) fits 34–47 | Approved 2026-11-29: the 75 maximum applies at every width, and the 45 minimum only from 768px up. Section 8 is updated |
| R7 | Text-secondary #71717A on Fog Fill #F4F4F5 is 4.40:1, below 4.5 | Never put secondary text on subtle fills in light mode; use text-strong #3F3F46 (9.50:1) there |
| R9 | A few short text boxes at 768 and 1440 fell under the 45-character minimum | Resolved 2026-11-29: the side tile on Raise a request and Placements at 1440 went from 400px to 408px, and the Ask Digii question bubble at 768 and 1440 from 300px to 392px, in light and dark |

---

## Build status

The three phases are in the Figma file "XIME Digii Campus — Student Web (Prototype)":
- 60 frames (light and dark) on one page.
- 17 components (14 with variants), and a Color collection with Light and Dark modes.
- 432 prototype links, with flows starting from Today at 1440, 768 and 375.

**Where the build differs from the plan above**
- Today at 1440: Next class sits beside Due soon and My request, then Announcements sits beside a 440px Events tile (section 5.6).
- The mobile command palette is a top sheet, not a full-screen sheet (section 5.5).
- Help Centre at 768 is one column, not DESIGN.md's 5:7 split.
- The Ask Digii panel is 460px wide at 768 and 1440.

**Last scripted audit (2026-11-29, all 60 frames)**

| Check | Result |
|---|---|
| Text contrast (2,918 text layers) | No failures. Lowest for normal-size text: 4.63 light, 5.35 dark |
| Text below 14px; wrapped 16px text with line-height under 1.5 | None |
| Content past the frame sides, or clipped | None. Page content behind an overlay is cropped at the screen edge on purpose and is left out |
| Targets under 44×44px (1,006 linked or interactive layers) | None |
| Sample-data banner | On all 60 frames |
| Overlay scrim opacity (18 frames) | 60% on all |
| Line length (estimated at 8px per character) | No failures against R8 |

Text dimmed behind an overlay is left out of the contrast and line-length checks. This audit did not test overlap, truncation, headline line count, mobile side gutter, non-text contrast, status labels or sample data. Those need a visual review before the design is built in code.

## In code

**P1 is built** in the workbench's Student view (`prototypes/help-centre-app/`): Today, the rail and dock, the theme switch, the command palette and Ask Digii. Tests: `tests/test_student_web.py`.

Differences from the Figma P1:
- The dock has Today, Timetable, Help, Me and **More**. Placements, Results, Mess and Outpass sit under More. Six labelled slots don't fit at 375px with 14px labels.
- Today at wide sizes uses two stacked columns (7:5) instead of a fixed bento grid, so tiles of different heights leave no gaps.
- Ask Digii answers are scripted from the portal's own data. There is no AI model.

**Redesign batch 1 is built** from the Figma page "Redesign · Batch 1" (fixes from the UX recommendations document, plus charts and motion). Tests: `tests/test_redesign.py`.

Differences from the Figma batch 1:
- The pass shows a large pass code, not a QR code: there is no QR library and no new packages are allowed.
- Today keeps the Notice board and Events tiles and the phone header keeps the theme switch and Ask Digii, which the Figma frames left out.
- The what-if picks the course closest to the 85% line, not a fixed day.
- Placement drives have no "View drive" button: there is no drive page to open yet.

**Redesign batch 2 is built** from the Figma page "Redesign · Batch 2" (Mess and Help dashboards, what-ifs and actions, feedback, events and fees). Tests: `tests/test_batch2.py`.

Differences from the Figma batch 2:
- The rebate prompt counts the meals a pass really covers: 8 for Fri 18:00 to Sun 19:00 (the Figma frame said 5).
- Events RSVP and calendar buttons live in the Today events tile, not a separate Events page.
- On wide screens the Mess rebate and ratings chart sit below the meals, not in a side column.
- Receipts download as sample text files, not PDFs: there is no PDF library and no new packages are allowed.

**Redesign batch 3 is built** from the Figma page "Redesign · Batch 3" (phone polish, Spaces, Private help). Tests: `tests/test_batch3.py`.

Differences from the Figma batch 3:
- The notice filter sheet keeps the existing "Show these on Home" wording and checkboxes.
- "Choose a pod" is a drop-down of free pods, with "Any free pod" as the default.
- The warden has no private inbox in this prototype; a concern sent to the warden only raises a notice saying so.

**Redesign batch 4 is built** from the Figma page "Redesign · Batch 4" (Me settings, warden's private inbox, feedback motion, phone carousels). Tests: `tests/test_batch4.py`.

Differences from the Figma batch 4:
- The warden's inbox is a tab in the faculty pane, not a separate rail.
- Today no longer shows the attendance, My request and Next class tiles; Right Now covers the next class.
- Deadline reminders are saved but not sent.
- The warden can ask for a hidden name once; after the student says no, the button goes away.

**Redesign batch 5 is built** from the Figma page "Redesign · Batch 5" (faculty revamp, faculty week grid, placements funnel, help service dashboard, notice art, timetable fit). Tests: `tests/test_batch5.py`.

Differences from the Figma batch 5:
- Maintenance keeps the request queue as its first section; Dashboard is second.
- Courses shows one card per course with marks status and the feedback reply rate; the question averages stay in Feedback (the existing summary there).
- Approvals reuse the existing request detail (journey, approve or decline, messages) on the right instead of the shorter Figma panel; there is no ₹10,000 limit line.
- The faculty week grid has no lunch band; the agenda is one tap away and is the default on phones.
- Funnel steps show their counts and shares as text, so there is no hover tooltip.

**Ask Digii as the one place to ask or search is built** (ASK-01 to ASK-04, proposed by the team after batch 5, not from a Figma page). Tests: `tests/test_ask_digii.py`.

What changed from P1:
- The student header stays pinned at every width. On a PC: name, an "Ask or search" box (Ctrl+K or /), the theme switch and the bell. On a phone: page title, an Ask icon and the bell; the theme switch is on Me. The header no longer shrinks on scroll (staff headers still do).
- The separate search box on Today is gone. Search lives in Ask Digii: typing shows "Ask", matching pages and matching items with group counts; Enter gives a direct answer.
- At 1100 px or more the panel docks as a third column beside the page (not modal) and stays open while the student moves around. Narrower it slides over the page; on a phone it fills the screen.
- Answers are rules over the student's own sample data, each with its source and a button to the page. With nothing typed, the panel shows up to 4 insights ranked by urgency, then suggested questions.
- Still no AI model (risk R3). A real model would need a server, a key and privacy rules for student data; that is a Lane B decision.
- To check in the usability test (research guide, section 3): do students find the Ask icon on a phone, do they type questions or page names, and do they trust answers that name their source?

## Next step

P2 (Timetable and Help Centre) and P3 (Campus, Placements and Profile) in code, after the owner reviews P1.
