# Changelog — Digii Interface

All changes to the Digii interface, plus the features added, are logged here. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

**Rules**
- One row per change. Every row links to a PRD requirement ID ([PRD.md](PRD.md)).
- A change is logged only after it's **live in that environment**, with a tested way to roll it back.
- A revert gets its own row.
- Never paste credentials, tokens or real student data here.

**Columns**
- **Type:** `Added` (new feature) · `Changed` · `Fixed` · `Removed` · `Security` · `Docs`
- **Lane:** `A` admin configuration · `B` vendor code · `C` prototype · `—` documentation
- **Env:** `demo` · `staging` · `pilot` · `production`

---

## Interface change log

| Date | PRD ID | Type | Module / area | Change (before → after) | Lane | Env | By | Verified how | Rollback | Link |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-11-14 | NAV-01–06, A11Y-03 | Added | Admin Console (prototype only) | Flat 76-tile grid → role-trimmed console with pinned/recent rows, tile descriptions, per-group search counts, merged/renamed modules (75), request-access state, same-tab opening | C | prototype | Prashant C (built with Claude) | Clicked through in Chrome: pin, open, recents, 3 roles, locked toggle, search, empty state. 7 bugs found and fixed (see 0.2.1) | Nothing to roll back: the live site is unchanged | [Canvas](https://claude.ai/artifact/JPtGW3dRngKmZZC48W1mKv) · `prototypes/admin-console/` |

<!-- Copy this row for each change:
| 2026-11-20 | NAV-01 | Changed | Admin Console / Roles and Privileges | Gate Pass tile visible to Administrator role → hidden | A | demo | Prashant C | Logged in as test admin; tile absent; Audit Log entry seen | Re-enable privilege "Gate Pass" for role | screenshot link |
-->

## Features added

| Date | Feature | PRD IDs | Env | Notes |
|---|---|---|---|---|
| 2026-11-14 | Admin Console redesign prototype (pins, recents, role trimming, smart search, request access) | NAV-01–06, A11Y-03 | prototype | Live product unchanged; prototype is for review before raising Lane B requests |

---

## Documentation releases

### [0.2.1] - 2026-11-14
#### Fixed (prototype)
- Empty highlight sliver after every tile name when not searching.
- Open and Request-access confirmations appeared off-screen; now a toast fixed to the bottom.
- Duplicate clear buttons in the module search (browser × + Clear).
- Area counts in the sidebar now follow the search.
- Open modules are listed before locked ones in each area.
- Summary counted areas with only locked modules.
#### Added (prototype)
- Search hint when locked modules also match ("1 more module matches, but you don't have access. Show them").

### [0.2.0] - 2026-11-14
#### Added
- Admin Console redesign prototype (Lane C) in `prototypes/admin-console/` and as a private canvas.

### [0.1.0] - 2026-11-14
#### Docs
- Added the interface review and risk analysis covering the feed, Admin Console and 15 modules (`docs/superpowers/plans/2026-11-14-digii-admin-interface-review.md`).
- Added PRD v1.0 with 31 requirements across security, accessibility, navigation, consistency, data and performance (`PRD.md`).
- Added the safe change process with three lanes (configuration, vendor code, prototype) and a 10-step gated workflow (`docs/SAFE-CHANGE-PROCESS.md`).
- Added this changelog and a pull-request template that requires a changelog entry.
