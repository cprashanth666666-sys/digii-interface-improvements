# How to Change the Digii Interface Safely

This is the step-by-step process for every change to the Digii interface. It goes with [PRD.md](../PRD.md), which says *what* to build, and [CHANGELOG.md](../CHANGELOG.md), which records *what was changed*.

---

## 1. Who can change what (the three lanes)

Digii is a vendor-hosted SaaS product. Its source code belongs to the vendor (CollPoll/Digii), and nobody outside the vendor's engineering team can deploy code to it. So every change goes through one of three lanes:

| Lane | What it covers | Who does it | Examples from our review |
|---|---|---|---|
| **A: Configuration** | Anything the Admin Console lets an administrator set | Institution admin (you) | Labels and nomenclature, Feed Settings, Notification Templates, Institution Settings, Roles & Privileges (which tiles each role sees), Quick Links in the sidebar |
| **B: Product code** | Layout, components, libraries, security headers, APIs | Vendor developers, via a change request | Upgrading CKEditor and AngularJS, `HttpOnly` cookies, CSP, removing `_blank` on V2 tiles, accessibility labels, table improvements |
| **C: Prototype** | Mock-ups and clickable prototypes that change nothing live | Design team (you) | Redesigned Admin Console, new salutation modal, unified header |

**Rule:** If a change isn't in Lane A, it's either a prototype (Lane C) or a change request to the vendor (Lane B). Never "fix" the live site with browser DevTools, extensions or injected scripts. Those changes only exist on your own screen, disappear on reload, and can corrupt data if they bypass validation.

---

## 2. Why this process is safe (the principles)

1. **Nothing reaches real users first.** Every change is tried in a non-production place first: the demo tenant, the vendor's staging environment, or a prototype.
2. **Every change can be undone.** Before changing anything, record the current value or screenshot it (Lane A), or keep a feature flag or rollback build ready (Lane B).
3. **Small changes.** One change per entry, so a problem can be traced to one cause.
4. **Two people check.** The person who makes a change doesn't approve it on their own.
5. **Each risk has a test.** Function, roles and permissions, accessibility, security and performance are each checked with a named method (Step 6).
6. **Everything is logged.** The PRD records the decision, the CHANGELOG records the change, and Digii's own **Audit Logs** module records configuration edits on the platform.
7. **Real personal data stays out of testing.** Use demo or test accounts, never real students or staff.
8. **Security issues are disclosed privately.** Security findings go to the vendor through private channels. They never go in public issues, social media or public repositories. This repository has been **public** since 2026-11-29 by the owner's decision, so keep new findings out of it.

---

## 3. The step-by-step process (all lanes)

| Step | Action | Output | Gate (must be true to continue) |
|---|---|---|---|
| 1 | **Raise it in the PRD.** Add or pick a requirement ID (for example `UX-05`). Describe the problem, who it affects and the evidence. | PRD row with status `Proposed` | The problem has evidence (screenshot, metric or user quote) |
| 2 | **Write acceptance criteria.** Describe the observable result ("tile hidden for roles without access"). | Criteria in the PRD row | Someone else could test it without asking you |
| 3 | **Choose the lane** (A, B or C) and the owner. | Lane and owner in the PRD | — |
| 4 | **Design or prototype** (Lane C first for anything visual). | Figma or HTML prototype link | Reviewed by at least one other person |
| 5 | **Make the change in a safe environment.** See Lane A/B details below. | Change applied in the demo tenant, staging, or a branch | Before-state recorded |
| 6 | **Test it** with the checklist below. | Test notes | All checks pass, or exceptions are signed off |
| 7 | **Pilot.** Release to one department, role or batch, ideally behind a feature flag. | Pilot feedback | No blocking issues for 1–2 weeks |
| 8 | **Roll out to everyone.** | Change live | Rollback steps ready |
| 9 | **Log it.** Add a CHANGELOG entry and set the PRD status to `Done`, including the version or date. | CHANGELOG row | Entry links back to the PRD ID |
| 10 | **Measure.** Compare against the baseline in the PRD (for example, unlabeled controls 411 → 0). | Metric in the PRD | Target met, or a follow-up item raised |

### Test checklist (Step 6)
- [ ] **Function:** the acceptance criteria pass.
- [ ] **Roles:** tested as admin, faculty, student and a limited admin. No tile or button leads to a 403.
- [ ] **Accessibility:** a Lighthouse or axe run shows no new violations. You can tab through with the keyboard and see focus. Images have alt text and icon buttons have labels.
- [ ] **Security (Lane B):** no new third-party script without SRI, no new `ng-bind-html`/`dangerouslySetInnerHTML` with user content, no secrets or personal data in `localStorage` or URLs.
- [ ] **Performance:** page weight and request count no worse than the baseline in the PRD.
- [ ] **Devices:** checked at 375px (phone), 768px (tablet) and 1440px (desktop).
- [ ] **Copy:** the brand name is "Digii", buttons are in sentence case, and dates show a timezone.

---

## 4. Lane A — configuration changes, step by step

Example: renaming a label or hiding a tile from a role.

1. Open the module (for example **Admin Console → Privileges and Permissions → Roles and Privileges**).
2. **Record the before-state:** screenshot the setting, and use any Export/Download option the module offers.
3. Make **one** change. Save.
4. Open a **private window**, log in as a test user with the affected role, and confirm the result.
5. Open **Admin Console → Reports And Logs → Audit Logs** and confirm the change was recorded (who and when).
6. Add a CHANGELOG row: lane `A`, module, before → after, how to revert.
7. **To revert:** set the value back from your screenshot or export, and log the revert as its own CHANGELOG row.

> Make Lane A changes on the **demo tenant** first. Only repeat them on the live institution tenant after the pilot step.

## 5. Lane B — product-code changes, step by step

For you (raising the request):
1. Write the PRD item with evidence and acceptance criteria.
2. Send it to the vendor as a change request (support ticket or account manager). Send **security items** through their private security contact, not general support.
3. Ask for: the target release, a staging URL where you can test it, and whether it ships behind a feature flag.
4. Test on staging using Step 6, then approve the pilot.

For the vendor's developers (include this in the request):
1. Create a branch from main: `feat/UX-05-console-role-trimming`.
2. Write the test first: unit or e2e for the behaviour, plus an axe check for UI.
3. Make the change behind a feature flag. The app already has a `featureFlags` service with 217 flags.
4. Open a pull request using the template. CI must pass lint, unit, e2e, `npm audit` (no new high or critical issues), axe, and Lighthouse performance budgets.
5. Deploy to staging, then to the pilot tenant with the flag on, then to everyone.
6. Roll out security headers (CSP) in `Report-Only` mode first, and enforce them only after reviewing violations.
7. **Rollback:** turn the flag off. If that's not enough, redeploy the previous build.

## 6. Lane C — prototypes, step by step

1. Build in Figma or as a static HTML page. Never point a prototype at the live API.
2. Use fake data, never copies of real student records.
3. Get it reviewed, then attach the link to the PRD item and hand it to Lane A or B.

---

## 7. Do not
- Edit the live site through DevTools or browser extensions, or "test" on production with real records.
- Share login credentials in chats, tickets or this repository. Use the vendor's user invitations or SSO instead.
- Post new security findings publicly, including in this repository, its issues or its pull requests.
- Bundle several unrelated changes into one release or one CHANGELOG entry.
