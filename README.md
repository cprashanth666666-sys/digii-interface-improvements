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
| [Student portal plan](docs/superpowers/specs/2026-11-28-digii-student-portal-design.md) | Ideation notes → features, decisions D1–D6, sprints; built in `prototypes/help-centre-app/src/` |
| [Student portal research guide](docs/research/student-portal-research-guide.md) | Interview and usability-test scripts for the work a prototype cannot do |
| [Vendor change requests](docs/VENDOR-CHANGE-REQUESTS-STUDENT-PORTAL.md) | What to ask the Digii vendor for, per feature |
| [docs/NAVIGATION-COVERAGE.md](docs/NAVIGATION-COVERAGE.md) | Workbook pages vs prototype: what exists, where, and what was checked |
| [docs/design/DESIGN.md](docs/design/DESIGN.md) | Design system for new screens (Geist, Zinc + Signal Red, status tints, components, anti-patterns) |
| [Interface review](docs/superpowers/plans/2026-11-14-digii-admin-interface-review.md) | Evidence: UI/UX review, module sweep, front-end and backend-surface inspection, risk register |

## Work on the interface
New to the repository? Follow [CONTRIBUTING.md](CONTRIBUTING.md): setup, running the portal, tests and pull requests.

## Build and test the workbench
```
node prototypes/help-centre-app/build.mjs
python -m pytest prototypes/help-centre-app/tests -q
```
The build inlines `src/*.js` into `dist/index.html`, the single page to publish. Tests need the tools in `requirements-dev.txt` and Playwright Chromium.

## Workflow in one line
Raise it in the PRD → prototype → change in demo/staging → test → pilot → roll out → log it in the CHANGELOG → measure.

## Confidentiality
The owner made this repository public on 2026-11-29. It includes front-end security observations about a vendor product (the interface review and PRD 6.1), made by inspecting the browser only. Please don't use them against any live system.
- Report new security findings to the vendor privately. Don't post them in issues or pull requests.
- Never commit credentials, tokens or real student data.
- The hosted website shows the prototype only, with sample data, and is not an official XIME or Digii service.
