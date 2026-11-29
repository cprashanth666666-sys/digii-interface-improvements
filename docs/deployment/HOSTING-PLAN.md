# Hosting plan: prototype website with Docker, Vercel and Tailwind

**Date:** 2026-11-29 · **Branch:** `feat/hosting` (stacked on `feat/student-portal`) · **Log:** [DEPLOYMENT-LOG.md](DEPLOYMENT-LOG.md)

## Goal
Put the student portal prototype on a website that the team, faculty and test students can open on their phones, with a short project page around it. The same build should run in Docker (for local runs or any other host) and on Vercel.

## What each tool does here
| Tool | Role | Why |
|---|---|---|
| **Vite** | Builds the website in `site/` | Fast static build; the prototype stays a single page it serves as-is |
| **Tailwind CSS** (v4) | Styles the website: landing page, header and disclaimer | Theme built from `docs/design/DESIGN.md` tokens (Geist, Zinc, Signal Red). The prototype keeps its own CSS until the component rewrite (architecture item A1/A8) |
| **Docker** | Multi-stage image: Node builds, nginx serves | Same output anywhere; security headers set in `nginx.conf` |
| **Vercel** | Hosting from the GitHub repo: preview per PR, production from `main` | Builds from source with `vercel.json`. Vercel does not run Docker images, so Docker and Vercel are two targets for one build |
| **GitHub Actions** | CI on every PR: build, Playwright tests, Docker build | The PR template's checks become automatic |

## Site structure
```
site/
  index.html          project page (Tailwind)
  src/main.css        Tailwind + theme tokens
  public/prototype/   copied from prototypes/help-centre-app/dist (build step)
  vite.config.js, package.json, vercel.json
Dockerfile, nginx.conf, .dockerignore (repo root)
.github/workflows/ci.yml
```
URLs: `/` is the project page and `/prototype/` is the working prototype.

## Safety rules for a public site
1. **Not mistakable for an official service.** A visible banner on every page: "Student design-thinking prototype. Sample data. Not an official XIME or Digii service." `noindex` (meta tag and `X-Robots-Tag` header) so search engines don't list it. No logos.
2. **No security findings on the site.** The site shows the prototype and the plan, not `docs/superpowers/plans/2026-11-14-digii-admin-interface-review.md` or PRD 6.1.
3. **Headers:** CSP limited to self plus Google Fonts, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `frame-ancestors 'none'`.
4. **No real data, no sign-in.** In-browser state only; it resets on reload.

## Decisions needed from you
| # | Decision | Why it matters | My recommendation |
|---|---|---|---|
| H1 | **Make the GitHub repo public?** | The repo holds security weaknesses of a vendor product (interface review, PRD 6.1, the vendor change requests). `README.md` and `docs/SAFE-CHANGE-PROCESS.md` say to keep it private and to report security issues privately. Making it public publishes them, including in git history. | Keep this repo private and deploy the website from it (Vercel can deploy a private repo). If a public repo is needed, create a new public repo with only `site/`, `prototypes/` and the student-portal docs, after a check that the security findings were reported to the vendor. |
| H2 | **Who can open the website?** | It names XIME and uses its course names | Public with the banner and `noindex`, or Vercel password protection (paid plans) for testing with students first |
| H3 | **Vercel account** | Deploying needs your Vercel account linked to the GitHub repo | You link the repo in the Vercel dashboard (or approve a CLI login); I add the config |

## Phases
| Phase | Work | Done when |
|---|---|---|
| P1 Site shell | Vite + Tailwind project page, disclaimer, `noindex`, copy step for the prototype | `npm run build` produces `dist/` with `/` and `/prototype/`; Playwright smoke test passes |
| P2 Docker | Multi-stage `Dockerfile`, `nginx.conf` with headers, `.dockerignore` | `docker build` and `docker run` serve both pages; headers verified with `curl -I` |
| P3 Vercel config | `vercel.json` (build, output, headers, clean URLs) | `vercel build` locally succeeds, or a preview deploy returns 200 with the headers |
| P4 CI | `.github/workflows/ci.yml` | Workflow passes on the PR |
| P5 Go live | After H1–H3: link Vercel, merge, production deploy | Production URL returns 200; banner visible; `noindex` present; prototype works on a phone |

Every step is recorded with its command, expected result, actual result and evidence in [DEPLOYMENT-LOG.md](DEPLOYMENT-LOG.md).
