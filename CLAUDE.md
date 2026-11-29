# Project instructions for AI coding assistants

Student portal design prototype for a PGDM college (XIME), built as a design-thinking project. Sample data only. Setup, file map and PR steps are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Commands
```bash
node prototypes/help-centre-app/build.mjs
python -m pytest prototypes/help-centre-app/tests -q
python -m pytest site/tests -q
```

## Code rules
- Edit `prototypes/help-centre-app/index.html`, `src/` and `data/`. Never edit `dist/`.
- Plain HTML, CSS and JavaScript. No new runtime packages.
- Features register through `window.DigiiCore.register`; use `DigiiData.now()` for time and `esc()` for any typed text.
- Interactive targets are at least 44 px; check 375, 768 and 1440 px.
- Follow `docs/design/DESIGN.md`.
- The Help Centre interaction choices are decided (PRD 6.7). Don't bring back the decision panel.
- Write a failing test before a fix or feature.

## Change rules
- Work on a `feat/` branch and open a PR. `main` deploys to the live site. Merge only when the repository owner asks.
- Add a `CHANGELOG.md` row per change; update `PRD.md` and its revision history when a requirement changes.

## Safety rules (public repository)
- Never commit credentials, tokens, `.env*` files or real student data.
- Report new security findings to the owner privately, never in issues or PRs.
- Never test against the real Digii platform or XIME systems.
- Keep the “not official” banner and `noindex` on the website.
