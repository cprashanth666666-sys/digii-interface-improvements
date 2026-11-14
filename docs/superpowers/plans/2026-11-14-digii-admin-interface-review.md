# Digii Admin Interface — Review, Risk Analysis & Recommended Changes

> **For agentic workers:** This is a review plus a change roadmap, not executable code. Nobody here has the Digii source code, so each task gives its acceptance check as something you can observe in the browser instead of a unit test. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Document how the current Digii admin experience behaves (UI, UX, front-end code and the backend surface the browser can see), rank the risks, and list prioritized changes a senior designer/developer would make.

**Scope:** Read-only inspection on 2026-11-14 of `demo.digiicampus.com` using an administrator account (role "Administrator", XIME Bangalore). Covered:
- the login page, `/feed` and `/adminConsole`, plus **15 modules** sampled across 11 of the 16 console groups;
- the API calls, response headers, cookies, browser storage, console errors, third-party hosts and JS bundles those pages produce.

**What "backend" means here:** No server code was available. "Backend" findings are what the server sends to the browser: endpoints, headers, payload shapes and auth storage. No server was probed, fuzzed or modified, nothing was saved or submitted, and no token or personal value is reproduced in this document.

**Method:** Chrome screenshots, the accessibility tree, in-page DOM/performance queries, and the network and console logs, at a 1646×926 window. Every number below comes from those queries. Items marked *(judgement)* are my assessment, not a measurement.

**Tech stack observed**

| Layer | Legacy shell (feed, console, ~38 modules) | V2 app (`/V2/#/…`, 38 modules) |
|---|---|---|
| Framework | AngularJS **1.3.20**, jQuery **3.4.1**, Bootstrap **3.4.1**, Moment **2.11.2**, Underscore 1.13.8 | React **19.2.1**, Ant Design, Vite |
| JS shipped | `main` 9.2 MB + `ext` 7.0 MB + `vendors` 1.2 MB + `admin` 0.1 MB (minified, gzipped, 100-day cache) | single entry chunk `index-*.js` ≈ **20 MB** raw, despite 109 dynamic imports |
| Fonts | Helvetica Neue / Roboto + 3 icon fonts | MarkPro / system stack |
| Rich text | CKEditor **4.14.0** from `cdn.ckeditor.com` | — |
| Edge | Cloudflare (Turnstile on login) | same |

---

## 1. Headline findings (worst first)

| # | Finding | Evidence | Severity |
|---|---------|----------|----------|
| 1 | **The session-style token is readable by JavaScript, and the page has weak XSS defences.** If any script injection lands, the token can be stolen. | Cookie `user` holds a 3-part (JWT-shaped) token and is visible to `document.cookie`, so it isn't `HttpOnly`. CSP allows `'unsafe-inline' 'unsafe-eval' https:`. CKEditor logs *"This CKEditor 4.14.0 version is not secure"*. AngularJS 1.3.20 is end-of-life. The feed has 361 `ng-bind-html` bindings. *(Whether `user` is the actual session credential needs server-side confirmation.)* | **Critical** |
| 2 | **End-of-life front-end libraries in production.** | AngularJS 1.3.20 (AngularJS support ended Dec 2021); CKEditor 4.14.0 (self-reports insecure, its message recommends 4.25.2-lts); jQuery 3.4.1 (below 3.5.0, which fixed known `htmlPrefilter` XSS issues); Bootstrap 3 (EOL); Moment 2.11.2 (2016). *Confirm exact CVEs with `npm audit`/Snyk against the real lockfile.* | High |
| 3 | **Two products stitched together.** Legacy and V2 differ in header, fonts, colours, navigation, 403 pages and theming. **All 38 V2 modules open in a new tab**, hard-coded in the console template. | Console tile markup: `ng-attr-target="{{pageUrl.indexOf('/V2/#/') !== -1 ? '_blank' : null}}"`; 38 of 76 tiles are `target=_blank`. | High |
| 4 | **The console shows tiles the admin isn't allowed to open.** | 3 of 15 sampled modules returned "no permission": **Attendance Management V1**, **Attendance Management V2** and **Gate Pass Management**. | High |
| 5 | **Personal data and the full user record are stored in the browser.** | `localStorage.userInfo` (2.7 KB) holds name, email, phone, roll number, father's name, photo, department and so on. The schema also carries **`password`, `token` and `key` fields (null today)**, which suggests the API serializes the whole user entity. `collegeConfig` also contains emails, and `featureFlags` exposes **217** flags. | High |
| 6 | **Heavy third-party tracking on an app that handles student data.** | Cookies and requests from **3 GA4 properties**, Google Ads (`_gcl_au`), Amplitude, Cloudflare Insights and `jsonip.com` (IP lookup). 20 external hosts load on the feed. V2 calls `/api/consent/status`; no consent banner seen in the legacy shell. *(judgement: relevant to India's DPDP Act 2023)* | High |
| 7 | **Supply-chain exposure.** | Only **2 of 21** script tags use Subresource Integrity. Scripts come from `cdn.ckeditor.com`, `codemirror.net`, `unpkg.com`, `maxcdn.bootstrapcdn.com`, `www.wiris.net/demo` (a *demo* endpoint) and the Razorpay and BillDesk SDKs, all on the home feed. The CSP's `https:` wildcard allows any HTTPS origin. | High |
| 8 | **Accessibility is near zero on the legacy shell.** | Feed: 193/193 images have no `alt`, 411 unlabeled controls, `<html lang="">`. Examination Planner: **814 of 1,630** controls unlabeled. V2 modules: 50% of controls unlabeled on some screens (Roles 12/23, Dues 6/12). | High |
| 9 | **Legacy performance problems.** | The feed has **≈14,700 AngularJS watchers** (debug info still on in production), **36 CKEditor instances** in **37 iframes**, the same three CKEditor CSS files refetched about 40 times each, and **36** calls to CKEditor's version-check service per load. | Medium |
| 10 | **A blocking salutation modal with outdated, wrong options.** | The modal can't be closed or skipped and has no `role="dialog"`/`aria-modal`. Options include *"Ms. - Single Woman"* (Ms. doesn't indicate marital status) and *"Mrs. - Married Woman"*. There's no "Miss" or "Mx.", military titles (Admiral, Governor) sit at the top, "Ar." and "Brig." come after "Sr." out of order, and "None" is last. The profile already shows "Mr. Prashant C". | Medium |
| 11 | **Data shown in the UI contradicts itself.** | Student rows show an "Alumni" chip with "Registered, 4th year", or "Alumni" status with "1st year". Audit Logs record identical actions twice in the same second, with timestamps that have no timezone. | Medium |
| 12 | **Confusing information architecture.** | 76 equal tiles; "V1/V2" in module names; duplicate "Reports"; Analytics and Marks Entering appear in three places; the **"Digii AI"** module is actually a faculty credit-allocation table. | Medium |
| 13 | **Inconsistent API surface.** | The feed fires **21** API calls on load, mixing `/rest/` and `/api/` prefixes and `v1`/`v2`/`V3` versions (`/api/feedV3`, `/rest/service/features/v2`, `/api/v1/appraisalManagement/…`). | Low–Medium |
| 14 | **Header and build hygiene.** | `X-Frame-Options: DENY, SAMEORIGIN` contradicts itself (CSP `frame-ancestors 'none'` covers it). `localhost:8080`/`localhost:5173` URLs are left in the production bundle. | Low |

### What's already done well
- HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, CSP `frame-ancestors 'none'` and a Permissions-Policy are all set. There's no `X-Powered-By` header.
- No public source maps. Bundles are content-hashed, gzipped and cached long-term.
- The actual session cookie may well be `HttpOnly` (it isn't visible to scripts). Only the `user` token is exposed.
- Microsoft SSO and Cloudflare Turnstile protect login.
- The V2 stack (React 19 + Ant Design) is current, and its screens (Student, Staff, Leave Management) look cleaner and more consistent. **That's the direction to standardize on.**

---

## 2. Module sweep (15 modules + console)

| Module | Shell | Result | Notable issues |
|---|---|---|---|
| Admin Console | Legacy | Works | 76 tiles / 16 groups; label click doesn't open the module; search keeps full group counts; same icon for Student and Audience Management |
| Student Management | V2 | Works | Table 1618px in a 1474px area (ID Card column hidden); 15 rows/page × 1,403 pages, no page-size control; contradictory status fields; unlabeled status icon |
| Staff Management | V2 | Works | Same table pattern as Student (good); "Designation" mostly "–"; 5/58 controls unlabeled |
| Leave Management | V2 | Works | Clear register with Policy filter and "Sandwich Rules" toggle (jargon with no help text); 10/66 unlabeled |
| Dues Management | V2 | Works (empty) | Four KPI cards all "0" above a bare "No data" table with no guidance on what to do; "FILTER" in caps vs "Filter" elsewhere; 6/12 unlabeled |
| Analytics | V2 | Works (empty) | Lands on "Select a Report" instead of a default dashboard; "User Management" holds only one report |
| Roles & Privileges | V2 | Works | **Different navigation pattern** from other V2 modules (text sidebar and breadcrumbs vs icon rail and back arrow); eye-icon "Actions" with no labels (12/23) |
| Attendance Mgmt V2 | V2 | **No access** | V2-style empty state: "contact your administrator" |
| Institutional Calendar | Legacy | Works | A *calendar* shown only as a table; no month/week grid, no date search; page heading is just "Digii" |
| Infrastructure Mgmt | Legacy | Works | 20+ category tabs in one horizontal strip ("Hostel_Room (936)", "St.Thomas Academic Building (0)"); 26/27 images without alt |
| Examination Planner | Legacy | Works | Icon-only side rail with no labels; **814/1,630 controls unlabeled**; 4,385 DOM nodes |
| Attendance Mgmt V1 | Legacy | **403** | Legacy-style 403: "contact Digiicampus support" (different wording from V2) |
| Admission Enquiries | Legacy | Works | Batch filter **defaults to 2020**; "Change status" button looks disabled with no hint why; 9/23 unlabeled |
| Audit Logs | Legacy | Works | Duplicate entries in the same second; names cut off ("Miscellaneous ."); no timezone; "View Change" wraps onto two lines; filters only by action and date (not user or entity) |
| Gate Pass Management | Legacy | **403** | Tile shown although access is denied |
| Digii AI | Legacy | Works | The name promises AI, but the screen is a credit-allocation table; numbers unformatted ("10000") |

**Not opened** (61 modules): includes Finance, Hostel, Procurement, NAAC, OBE and Integration. Their behaviour is unverified.

---

## 3. Screen-level UX notes (carried over from the first pass)

**Login:** The first paint shows an empty dark screen until the illustration loads. The Sign in button is greyed out with no reason given while the Cloudflare check runs. A whole card holds a single Microsoft SSO button. The field label "Registration id/email/phone no." is inconsistent.

**Feed:** The left rail has 20+ items mixing personal (Payslip) and admin (Marks Entering) entries, followed by an ad-hoc "Links" block. The dashboard tiles repeat sidebar items. Compulsory declarations appear as a raw wall of text. The right column is mostly empty apart from a permanent email-verification nag. Search doesn't say what it covers. Brand names are mixed: Digii, Digiicampus, CollPoll, VITAA.

---

## 4. Risk register

Likelihood (L) and Impact (I) are on a 1–3 scale; Score = L × I. Scores are *(judgement)* based on the evidence above.

| ID | Risk | L | I | Score | Mitigation (task) |
|---|---|---|---|---|---|
| R1 | XSS → token theft → account takeover (JS-readable token + permissive CSP + insecure CKEditor + EOL AngularJS + 361 `ng-bind-html`) | 2 | 3 | **6** | T1, T2 |
| R2 | Known-vulnerable libraries exploited or flagged in a customer security audit | 3 | 2 | **6** | T2 |
| R3 | Personal data exposure from browser storage on shared lab or library PCs; a future backend change fills `password`/`token` in the user record | 2 | 3 | **6** | T1 |
| R4 | Privacy and regulatory exposure from trackers on student/staff data without clear consent | 2 | 3 | **6** | T3 |
| R5 | A compromised third-party CDN script (no SRI, wildcard CSP) | 1 | 3 | 3 | T1 |
| R6 | Admin confusion and support tickets from tiles that lead to 403, V1/V2 duplicates and misnamed modules | 3 | 1 | 3 | T5 |
| R7 | Slow and memory-heavy pages on low-end campus machines (17.5 MB legacy JS, 14.7k watchers, 20 MB V2 chunk) | 3 | 1 | 3 | T7 |
| R8 | Wrong decisions made from contradictory statuses or duplicate audit entries | 2 | 2 | 4 | T8 |
| R9 | Accessibility non-compliance (screen-reader users can't operate the app) | 3 | 2 | **6** | T4 |
| R10 | The legacy shell blocks hiring and maintenance because AngularJS 1.3 skills are scarce | 3 | 2 | **6** | T6 |

---

## 5. Recommended changes (prioritized roadmap)

The sequence is: fix trust and safety, then accessibility and navigation, then consistency, then performance and polish. Each task can ship and be checked on its own.

### Task 1: Auth & data-in-browser hardening (P0)
**Area:** Auth/session layer, user API serializer, legacy bootstrap.
- [ ] Make every credential cookie `HttpOnly; Secure; SameSite=Lax` (or `Strict`). Stop exposing the `user` token to JavaScript.
  **Check:** `document.cookie` in the console shows no 3-part token.
- [ ] Return a slim user DTO from the API. Drop `password`, `token` and `key` from the schema entirely, not just set them to null.
  **Check:** The `userInfo` response has no `password`/`token`/`key` keys.
- [ ] Stop persisting personal data in `localStorage`. Keep it in memory or in `sessionStorage`, and clear it on logout.
  **Check:** After logout, `localStorage` has no `userInfo`/`collegeConfig`.
- [ ] Tighten the CSP. Remove `'unsafe-eval'`, replace `'unsafe-inline'` with nonces, and replace `https:` with an explicit host allowlist. Roll out in `Content-Security-Policy-Report-Only` first.
- [ ] Add SRI to every third-party `<script>`, or self-host them. Replace the `wiris.net/demo` endpoint with a licensed one. Load payment SDKs only on payment pages. Remove `jsonip.com`.
- [ ] Fix `X-Frame-Options` to a single value (`DENY`).

### Task 2: Patch or replace end-of-life libraries (P0)
**Area:** Legacy dependencies.
- [ ] Upgrade CKEditor 4.14.0 → 4.25.x-LTS now (licensed), then plan a move to CKEditor 5 or the editor V2 uses.
  **Check:** No "not secure" CKEditor error in the console.
- [ ] Upgrade jQuery to ≥ 3.7, and Moment to its latest (or replace it with `date-fns`/`Intl`).
- [ ] Audit all 361 `ng-bind-html` uses. Make sure none receive values passed through `$sce.trustAsHtml` from user-generated content.
- [ ] Turn off AngularJS debug info in production (`$compileProvider.debugInfoEnabled(false)`).
  **Check:** `angular.element(document.body).scope()` returns `undefined`.
- [ ] Run `npm audit`/Snyk on both lockfiles and record the CVE list.

### Task 3: Privacy & consent (P0)
**Area:** Analytics bootstrap, both shells.
- [ ] Inventory the trackers (3× GA4, Google Ads, Amplitude, Cloudflare Insights) and keep one product-analytics tool. Remove Google Ads conversion tracking from the admin and student app.
- [ ] Gate analytics behind the existing `/api/consent/status`, and show a consent UI in the legacy shell too.
- [ ] Mask personal data in tables (email and phone) by role. Never send page URLs that carry IDs to analytics.

### Task 4: Accessibility baseline (P0)
**Area:** Shared layout and icon components in both shells.
- [ ] Set `<html lang="en">`. Give every content image an `alt` and decorative ones `alt=""`. Give every icon-only button an `aria-label` (Examination Planner rail, eye icons, pencil icons, settings gear).
  **Check:** axe/Lighthouse accessibility score ≥ 90 on `/feed`, `/adminConsole`, Examination Planner and Roles & Privileges.
- [ ] Make modals proper dialogs: `role="dialog"`, `aria-modal="true"`, a labelled heading, focus trap, and Esc/close.
- [ ] Make the whole tile (icon + label) the click target in the Admin Console.

### Task 5: Admin Console & navigation (P1)
**Area:** `/adminConsole`, privilege service.
- [ ] Build the tile list from the **same privilege check the module routes use**, so no tile leads to a 403.
  **Check:** For the demo admin, Attendance V1/V2 and Gate Pass tiles are hidden, or show a "Request access" state.
- [ ] Add Pinned and Recently used rows, a one-line description per tile, and a unique icon per module.
- [ ] Merge "Attendance Management V1/V2" into one module, rename the duplicate "Reports", and rename "Digii AI" to what it does (for example "AI Credits").
- [ ] Search: show "2 of 7" per group, highlight matches, and label keyword-only hits. Add a `Ctrl+K` command palette.
- [ ] Use **one** 403/no-access page (the V2 version) with a "Request access" action and one support route.

### Task 6: Unify the shell (P1)
**Area:** Global header, routing; migration plan.
- [ ] Put the V2 header on every page. Open modules in the same tab (remove the `_blank` rule in the console template) and add breadcrumbs.
- [ ] Choose one V2 local-navigation pattern (labelled sidebar + breadcrumbs, as in Roles & Privileges) and apply it to every V2 module.
- [ ] Migrate legacy modules to V2 one at a time, starting with high-traffic or high-risk ones (Feed composer, Examination Planner, Audit Logs). Track the count: 38 legacy → 0.

### Task 7: Performance (P2)
**Area:** Feed, V2 build.
- [ ] Feed: use **one** shared CKEditor instance created when the user focuses a comment box (not 36), and stop the repeated version checks.
  **Check:** CKEditor instances on load = 0–1, iframes < 5.
- [ ] Cut the watcher count: use one-time bindings (`::`) and pagination or virtual scroll on the feed.
  **Check:** watchers < 3,000.
- [ ] V2: split the 20 MB entry chunk with route-level `React.lazy` and vendor chunks, and confirm Brotli/gzip on the CDN.
  **Check:** entry chunk < 500 KB gzipped.
- [ ] Back end: add a single `/api/home` aggregation endpoint to replace the 21 calls the feed makes on load. Standardize on `/api/v{n}/…`.

### Task 8: Data presentation & integrity (P2)
**Area:** Student/Staff tables, Audit Logs.
- [ ] Pick one authoritative lifecycle field for students and derive the chip, year and status from it.
- [ ] Remove duplicate audit writes, show timestamps with a timezone (IST), and add user and entity filters.
- [ ] Tables: page-size selector, jump-to-page, compact density, a column picker so wide tables fit, and a legend for status icons.
- [ ] Empty states: explain what the module does and offer the main action (for example, Dues "No dues yet — Create a due").

### Task 9: Content & copy (P2)
**Area:** Salutation modal, labels.
- [ ] Salutation modal: make it skippable, prefill it from the profile, and fix the options (Mr., Ms., Mrs., Miss, Mx., Dr., Prof., then the rest alphabetically, with no marital-status descriptions). Show it at most once.
- [ ] One brand name (Digii) in the UI, sentence-case buttons ("Filter"), a sensible default batch (the current one, not 2020), and number formatting (10,000).
- [ ] Calendar: add a month/week grid view next to the list.

---

## 6. Review Focus (things the tasks could still miss)
1. **Mobile and tablet:** not measured here (the Chrome window couldn't be resized). Your own screenshot shows the legacy feed at about 650px with a hamburger menu, but the V2 tables (1618px wide) will almost certainly need horizontal scroll on phones. Test at 375px and 768px.
2. **Role variety:** only one admin account was used. Test the 403 fixes in Task 5 with faculty, student and limited-admin roles.
3. **Bookmarks and deep links** to legacy URLs must redirect once modules move to V2 (Task 6).
4. **CSP rollout** (Task 1) can break inline handlers across 38 legacy modules, so run it in Report-Only mode and gather violations first.
5. **Payment flows** (Razorpay, BillDesk) must still work once SDKs load only on payment pages.

## 7. What I did *not* verify
- 61 of the 76 modules, and every write flow (nothing was saved or submitted).
- Server-side code, database, logs and the real CVE list (requires the lockfiles).
- Whether the JS-readable `user` cookie is the actual session credential or a secondary token.
- Cold-cache load times, mobile layouts, and V2 dark mode.
