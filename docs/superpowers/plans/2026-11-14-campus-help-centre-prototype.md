# Campus Help Centre (3-portal complaint ticketing) Prototype Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** A clickable prototype in which a student raises a maintenance complaint, a faculty approver signs off where the rules require it, the maintenance vendor updates progress, and the student follows it all as a ticket journey with checkpoints.

**Architecture:** One interactive `.dc.html` artboard on the existing Digii canvas. All three portals live in one artboard with shared `state.tickets`, so actions in one portal show up in the others (the canvas format needs a shared-state flow to be one artboard). A prototype-only bar switches portals and shows each portal's unread count.

**Tech Stack:** Design-canvas `.dc.html` (DCLogic class, `sc-for`/`sc-if`), Geist + Geist Mono, inline SVG icons.

**Spec:** User request (2026-11-14) + `PRD.md` section 6.7 (HELP-01..HELP-10, added in Task 2) + `docs/design/DESIGN.md` (Task 1).

## Global Constraints
- Three portals: **Student**, **Faculty (approver)**, **Maintenance vendor**, all in one institution tenant.
- Approval is needed only for: Furniture replacement, Room change, or any job where the vendor sends a quote. Everything else goes straight to maintenance, and faculty are kept informed.
- Signature = typed full name + explicit confirmation checkbox, stored with a timestamp, and shown in the journey.
- The student journey shows done checkpoints (with time, actor and note), one **current** checkpoint naming who it's waiting on, and upcoming checkpoints.
- Design follows `docs/design/DESIGN.md`: no Inter, no emoji, no pure black, one accent, 44px targets, real `<button>`/`<label>` elements.
- No real personal data; sample names only.

## Review Focus
1. Submitting the raise form empty or with a too-short description → inline errors, no ticket created.
2. Raising a complaint for a place that already has an open ticket in the same category → offer to follow it, and count affected students.
3. Declining a ticket or asking for details → the student sees the reason and can reply; the journey shows it as blocked or waiting, not as progressing.
4. Student says "Still not fixed" → ticket reopens, the vendor is notified, and the journey shows the reopen.
5. Switching portals mid-action → each portal keeps its own selected ticket; unread badges clear only for the portal being viewed.

---

### Task 1: Design system (DESIGN.md)
**Files:** Create `docs/design/DESIGN.md`
- [ ] Write the stitch-format DESIGN.md: atmosphere (density 5, variance 4, motion 3), Zinc palette + Signal Red accent + muted status tints, Geist/Geist Mono, components, layout, motion, anti-patterns.
- [ ] Check: every color has a name, hex and role; at most one accent; no Inter; text colors pass 4.5:1 on their surfaces.

### Task 2: PRD requirements
**Files:** Modify `PRD.md` (add section 6.7, revision 1.2)
- [ ] Add HELP-01..HELP-10 with acceptance criteria, lane C → B.

### Task 3: Build the prototype artboard
**Files:** Create `prototypes/admin-console/project/HelpCentre.dc.html`; modify `prototypes/admin-console/project/canvas.json` (new board + demo sticky)
- [ ] Data: 5 seed tickets covering awaiting-approval (category rule), awaiting-approval (vendor quote), assigned-not-accepted, in-progress, resolved-awaiting-confirmation.
- [ ] Student: My tickets list with progress bar; Raise form (category chips, location, urgency, photo placeholder, description) with validation and duplicate detection; ticket journey; confirm or reopen; reply to an info request.
- [ ] Faculty: Needs-approval and Informed lists; detail with Approve & sign / Decline with reason / Ask for details.
- [ ] Maintenance: jobs grouped New / In progress / On hold / Waiting for approval / Done; Accept with ETA, Send quote, Start, quick progress updates + note, Hold with reason, Resume, Mark fixed with note.
- [ ] Notifications: each action notifies the other portals; the badge clears when that portal is opened; a "New for you" strip lists them.
- [ ] Publish to the canvas.

### Task 4: End-to-end click-through
- [ ] Scenario A: Student raises an Electrical ticket → Maintenance accepts (ETA), starts, posts an update, marks fixed → Student sees each checkpoint, confirms → closed.
- [ ] Scenario B: Faculty approves the chair ticket with a signature → it appears in Maintenance New jobs; the signature is shown in the student journey.
- [ ] Scenario C: empty submit shows errors; duplicate place offers Follow.
- [ ] Expected: each step visible in the target portal without reload; badges count correctly.

### Task 5: Review, log, commit
- [ ] Fresh reviewer pass on `HelpCentre.dc.html` (logic, a11y, format rules).
- [ ] CHANGELOG entry (0.3.0), README link, commit on the `feat/help-centre-prototype` branch.
