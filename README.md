# Digii Interface Improvements

A private working repository for reviewing and improving the Digii (Digiicampus) admin interface, as part of a design-thinking project.

> This repository contains no Digii source code, and it changes nothing on the live platform. It holds the evidence, the requirements, the process and the change log.

| File | Purpose |
|---|---|
| [PRD.md](PRD.md) | What to change and why: 31 requirements with acceptance criteria, baselines and status, plus its own revision history |
| [CHANGELOG.md](CHANGELOG.md) | Log of every interface change and feature added (date, PRD ID, module, before → after, rollback) |
| [docs/SAFE-CHANGE-PROCESS.md](docs/SAFE-CHANGE-PROCESS.md) | How to make changes safely: three lanes and 10 gated steps |
| [Admin Console prototype](https://claude.ai/artifact/JPtGW3dRngKmZZC48W1mKv) | Clickable redesign (Lane C); source in `prototypes/admin-console/` |
| [Campus Help Centre prototype](https://claude.ai/artifact/JPtGW3dRngKmZZC48W1mKv) | 3 role portals (Student, Faculty, Maintenance) for complaint tickets; second artboard on the same canvas |
| [Help Centre workbench](https://claude.ai/artifact/RnJWcs9cTRKsJ6SLPdH5sp) | Working 3-portal prototype, no sign-in, with switchable interaction options you can save; source in `prototypes/help-centre-app/` |
| [docs/NAVIGATION-COVERAGE.md](docs/NAVIGATION-COVERAGE.md) | Workbook pages vs prototype: what exists, where, and what was checked |
| [docs/design/DESIGN.md](docs/design/DESIGN.md) | Design system for new screens (Geist, Zinc + Signal Red, status tints, components, anti-patterns) |
| [Interface review](docs/superpowers/plans/2026-11-14-digii-admin-interface-review.md) | Evidence: UI/UX review, module sweep, front-end and backend-surface inspection, risk register |

## Workflow in one line
Raise it in the PRD → prototype → change in demo/staging → test → pilot → roll out → log it in the CHANGELOG → measure.

## Confidentiality
This repo documents security weaknesses in a vendor product. **Keep it private.** Report security items to the vendor privately, and never commit credentials, tokens or real student data.
