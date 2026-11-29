# Deployment log

Each step: what is done, the command, what should happen, what did happen, and its status. A step is **Done** only when its validation ran and passed. **Waiting** means it needs a decision or an action from the owner.

Plan: [HOSTING-PLAN.md](HOSTING-PLAN.md)

| # | Date | Phase | Step | Command or action | Expected | Actual | Status |
|---|---|---|---|---|---|---|---|
| 0.1 | 2026-11-29 | Validate | Prototype tests | `python -m pytest prototypes/help-centre-app/tests -q` | All pass | 61 passed | Done |
| 0.2 | 2026-11-29 | Validate | PR state | `gh pr view 1 --json state,mergeable` | Open, mergeable | OPEN MERGEABLE | Done |
| 0.3 | 2026-11-29 | Validate | Tooling | `docker --version`, `docker info`, `vercel --version`, `npm view` | Docker running; packages available | Docker 29.8.0 running; Vercel CLI not installed (use `npx vercel@65.16.0`); vite 8.3.8 and tailwindcss 4.3.5 picked (released before 15 Nov) | Done |
| 0.4 | 2026-11-29 | Decide | H1 make repo public | Owner decision | Decision recorded | Owner chose to make this repo public, accepting that the security findings and history become public. Secret scan of all history: no keys, tokens or passwords; owner e-mail is the commit author | Decided |
| 0.5 | 2026-11-29 | Decide | H2 public or protected site | Owner decision | Decision recorded | Public, with banner and noindex | Decided |
| 0.6 | 2026-11-29 | Decide | H3 Vercel account link | Owner decision | Decision recorded | Vercel CLI from this machine; owner completes sign-in | Decided |
| 1.1 | 2026-11-29 | P1 Site | Write smoke tests first | `python -m pytest site/tests -q` | Fail (no site yet) | 4 errors: build missing | Done (RED seen) |
| 1.2 | 2026-11-29 | P1 Site | Vite + Tailwind project page; copy step wraps the prototype in a proper document (doctype, `lang`, noindex, banner, `?demo=1` clock) | `npm install` (vite 8.3.8, tailwindcss 4.3.5), `npm run build` | Build succeeds; 4 tests pass | 4 passed | Done |
| 1.3 | 2026-11-29 | P1 Site | Visual check in browser | `npm run preview`, open `/` and `/prototype/?demo=1` | Page renders; prototype in standards mode with banner | Both render; `document.compatMode` = CSS1Compat | Done |
| 2.1 | 2026-11-29 | P2 Docker | First image build | `docker build -t digii-portal-site:local .` | Image builds | Failed: rolldown native binding missing (npm optional-deps bug #4828; lockfile made on Windows) | Fixed in 2.2 |
| 2.2 | 2026-11-29 | P2 Docker | Regenerate lockfile with all platform bindings | `npm install --package-lock-only` | Lock lists linux-x64-gnu, linux-x64-musl and win32 bindings for rolldown and Tailwind oxide | All six present | Done |
| 2.3 | 2026-11-29 | P2 Docker | Rebuild | `docker build …` | Image builds | Failed again: Node 22.11 below the bindings' engine range (`^20.19 \|\| >=22.12`), so npm skipped them | Fixed in 2.4 |
| 2.4 | 2026-11-29 | P2 Docker | Node 22.12.0 base image; `engines.node >=22.12.0` in `site/package.json` | `docker build …`, `docker run -p 8088:80 …`, `curl` | 200 for `/` and `/prototype/?demo=1`, 404 for unknown path, 5 security headers, banner present, healthcheck healthy | All as expected; image 72.3 MB; health "healthy" | Done |
| 2.5 | 2026-11-29 | P2 Docker | CSP does not break the prototype | Open `http://localhost:8088/prototype/?demo=1`, use Outpass tab, read console | No errors; fonts load | No console errors; Geist loaded; standards mode | Done |
| 3.1 | 2026-11-29 | P3 Vercel | `vercel.json` at repo root (install, build, output `site/dist`, headers, clean URLs) | JSON parse | Valid | Valid | Done |
| 3.2 | 2026-11-29 | P3 Vercel | Run Vercel's install and build commands in a clean Linux container (`node:22.12.0`, glibc like Vercel) | `docker run … sh -c "$installCommand && $buildCommand"` | `site/dist/index.html` and `site/dist/prototype/index.html`, both with noindex | Both present, noindex in both | Done |
| 3.3 | 2026-11-29 | P3 Vercel | Sign in and link project | `npx vercel@65.16.0 login` (owner completed device sign-in), `vercel link --yes --project digii-student-portal` | Project linked | Linked to team ABCIS (hobby); `.env.local` token file created and git-ignored; `.vercelignore` excludes it | Done |
| 4.1 | 2026-11-29 | P4 CI | `.github/workflows/ci.yml`: prototype tests, site tests, Docker build and smoke test | YAML parse | Valid | Valid | Done |
| 4.2 | 2026-11-29 | P4 CI | First CI run on push | `gh run watch 46224358407` | Both jobs pass | Build and test: success; Docker image: success | Done |
| 3.4 | 2026-11-29 | P3 Vercel | First deploy | `vercel deploy --yes` | Deployment ready | Ready in 6 s. As the project's first deploy it went to **Production**: https://digii-student-portal.vercel.app | Done |
| 3.5 | 2026-11-29 | P3 Vercel | Validate deployment URL (protected) | `vercel curl / --deployment <url>` | 200 and all headers | `/` 200, `/prototype/` 200, 5 security headers present. Direct `curl` to the deployment URL gets 302 (Vercel protects deployment URLs behind login; normal) | Done |
| 5.1 | 2026-11-29 | P5 Live | Validate public production URL without login | `curl` https://digii-student-portal.vercel.app | `/`, `/prototype/`, `?demo=1` 200; unknown 404; banner; noindex meta and header | All as expected | Done |
| 5.2 | 2026-11-29 | P5 Live | Phone check in a real browser | Browser at 375 px: book an outpass on `/prototype/?demo=1` | Works, no overflow, no console errors | Pass OP-2401 issued; standards mode; no overflow; no console errors | Done |
| 5.3 | 2026-11-29 | P5 Live | GitHub integration | `vercel git connect --yes` | Repo connected | Already connected; pushes to branches create previews; production branch is `main` | Done |
| 6.1 | 2026-11-29 | Setup | Vercel get-started guide §1: global CLI | `npm install --global vercel@latest`, `vercel whoami` | CLI installed, signed in | CLI 68.0.0; signed in as cprashanth666666-7623 | Done |
| 6.2 | 2026-11-29 | Setup | Guide §2: Vercel guidance for the agent | Check installed plugins | Plugin or skills present | Vercel plugin already installed in Claude Code (its `vercel:*` skills are available) | Done |
| 6.3 | 2026-11-29 | Setup | Guide §3: Vercel MCP | `search_vercel_documentation`, `list_teams`, `get_project` after two team-access approvals | Team ABCIS visible | Docs search works; connector signed in as the same account (default team ABCIS) but `get_project` still 403 and `list_teams` empty after the owner approved two consent links. Recorded as blocked; the CLI covers the same reads (`vercel project inspect`, `vercel ls` work). The plugin's own MCP entry needs `/mcp` sign-in in a terminal `claude` session | Blocked |
| 5.4 | 2026-11-29 | P5 Live | Git integration creates previews | Push of `feat/hosting` (a446e68) | Preview deployment Ready | Preview Ready in 6 s (digii-student-portal-9spk1oac2-abcis.vercel.app) | Done |

## Vercel agent setup (per vercel.com/get-started.md)
```
▲ Vercel agent setup is partly ready
CLI: 68.0.0, authenticated as cprashanth666666-7623
Guidance: plugin (already installed in Claude Code), user scope
MCP: blocked: claude.ai Vercel connector has no access to team ABCIS after two approvals (403); plugin MCP entry needs /mcp sign-in
MCP config: managed by the claude.ai connector and the Vercel plugin; no file changed
Authenticated MCP check: list_teams returned no teams; get_auth_user succeeded
Reload: not needed
```
| 7.1 | 2026-11-29 | Merge | Merge PR #1 (student portal) into `main` | `gh pr merge 1 --merge` | Merged | Merge commit 84834f8 | Done |
| 7.2 | 2026-11-29 | Merge | Production deploy of 84834f8 | Vercel Git integration | Ready or harmless | **Error**: "Container service must specify an entrypoint". `main` had no `vercel.json` yet, and the project's framework preset is "Container" (set by Vercel, likely from the Dockerfile). Live site kept serving the previous deploy | Superseded by 7.4 |
| 7.3 | 2026-11-29 | Merge | Open and merge PR #2 (hosting) after checks | `gh pr checks 2`, `gh pr merge 2 --merge` | All checks pass; merged | CI (both jobs, push and PR), Vercel and Vercel Preview Comments passed; merge commit 97d3a8c | Done |
| 7.4 | 2026-11-29 | Merge | CI and production deploy of 97d3a8c | `gh run watch`, `vercel ls` | CI passes; production Ready | CI: Build and test success, Docker image success. Production deployment 3kv7ny64a Ready (vercel.json sets `framework: null`) | Done |
| 7.5 | 2026-11-29 | Follow-up | Framework preset | Project settings → Framework Preset → Other | Preset no longer "Container" | Not changed (account setting; needs owner) | Recommended |
| 8.1 | 2026-11-29 | Merge | Merge PR #3 (decided interaction, panel removed) after checks | `gh pr checks 3`, `gh pr merge 3 --merge` | All checks pass; merged | CI (both jobs, push and PR), Vercel, Vercel Preview Comments passed; merge commit 7d1949f | Done |
| 8.2 | 2026-11-29 | Merge | Point PR #4 (personal timetable) at `main`, wait for checks, merge | `gh pr edit 4 --base main`, `gh pr checks 4`, `gh pr merge 4 --merge` | All checks pass against `main`; merged | All 6 checks passed; merge commit dec5636 | Done |
| 8.3 | 2026-11-29 | Live | CI and production deploy of dec5636 | `gh run watch`, `vercel ls` | CI passes; production Ready | Build and test success, Docker image success; production deployment 74jw55vcb Ready | Done |
| 8.4 | 2026-11-29 | Live | Live site check in a browser | Open `/prototype/?demo=1`, read the page | No decision panel; decided choices fixed; personal timetable; no errors | Panel absent (only a code comment mentions it); `DigiiCore.decisions()` = tap, rules, timeline, chips, auto, both; Ananya's Monday = MA G1 11:45, IB-B 16:35; no console errors | Done |
