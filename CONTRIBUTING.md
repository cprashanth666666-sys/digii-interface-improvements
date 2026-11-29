# How to work on this interface

This guide takes you from a repository invitation to a merged change. You'll set up your computer, run the portal, edit it and open a pull request (PR).

The portal is a design prototype that runs in the browser with sample data. It has no server, no database and no sign-in, so you don't need any password, API key or Vercel account.

## Before you start

Accept the invitation in your email or on your [GitHub notifications page](https://github.com/notifications). Then install these tools:

| Tool | Version | Needed for |
|---|---|---|
| [Git](https://git-scm.com/downloads) | Any current release | Getting and sending code |
| [Node.js](https://nodejs.org/en/download) | 22.12.0 or later | Building the portal and the website |
| [Python](https://www.python.org/downloads/) | 3.12 or 3.13. The pinned test tools don't install on 3.14 | Running the tests |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Optional | Checking the container image locally |

## Set up your computer

Clone the repository and create a Python virtual environment inside it:

```bash
git clone https://github.com/cprashanth666666-sys/digii-interface-improvements.git
cd digii-interface-improvements
python -m venv .venv
```

Activate the environment each time you open a new terminal. On Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

On macOS or Linux, where the first command may be `python3`:

```bash
source .venv/bin/activate
```

Install the test tools, the test browser and the website packages:

```bash
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
npm ci --prefix site
```

## See the portal in your browser

Build the website, then serve it on your computer:

```bash
npm run build --prefix site
npm run preview --prefix site
```

Open <http://localhost:4173/prototype/?demo=1>. The `?demo=1` part fixes the clock at Monday 30 November 2026, so the timetable and deadlines show sample activity. After you edit a file, stop the server with `Ctrl+C` and run both commands again.

## Run the tests

Run both test suites before you open a PR. Each one builds what it tests.

```bash
python -m pytest prototypes/help-centre-app/tests -q
python -m pytest site/tests -q
```

All tests must pass. To check the container image too, start Docker Desktop and run:

```bash
docker build -t digii-portal-site .
docker run --rm -p 8088:80 digii-portal-site
```

Then open <http://localhost:8088/prototype/?demo=1>.

## Find the file to change

All portal code is in `prototypes/help-centre-app/`:

| To change | Edit |
|---|---|
| Page frame, Help Centre tickets, home page, theme colors | `index.html` |
| Shared form controls and the styles for the newer screens | `src/ui.js` |
| Sample students, courses, faculty and holidays | `src/data.js` |
| Term 5 timetable sessions | `data/timetable-term5.json` |
| One feature, such as the timetable, mess or outpass | The file with that name in `src/` |
| Project web page around the prototype | `site/index.html` and `site/src/main.css` |

Don't edit anything in `dist/`. The build overwrites it.

Each feature file registers itself with `window.DigiiCore.register`. The comment under the “module API” heading in `index.html` lists what a module can provide, and `src/mess.js` is a short, complete example. To add a module, create a file in `src/` and add its `<script src="src/your_module.js"></script>` line at the end of `index.html`.

Follow these rules in the code:

- Read the time from `window.DigiiData.now()` so the demo clock and the tests work
- Pass any text that a person typed through `esc()` before you put it in HTML
- Keep buttons and fields at least 44 pixels tall, and check your screen at 375, 768 and 1440 pixels wide
- Follow [the design system](docs/design/DESIGN.md) for colors, type and components
- Add no packages to the portal: it's plain HTML, CSS and JavaScript

## Send your change

Work on a branch, never on `main`. Everything merged into `main` goes to the [live site](https://digii-student-portal.vercel.app).

1. Get the latest code: `git switch main`, then `git pull`.
2. Create a branch: `git switch -c feat/short_description`.
3. Make one change, with a test that fails without it.
4. Add a row at the top of the entries in [CHANGELOG.md](CHANGELOG.md). If the change meets or adds a requirement, update [PRD.md](PRD.md) and its revision history.
5. Run both test suites.
6. Commit, then push: `git push -u origin feat/short_description`.
7. Open a PR on GitHub and fill in the template.
8. Wait for the **Build and test** and **Docker image** checks to pass, then ask the repository owner for a review.
9. After approval, let the owner merge it.

Vercel also builds a preview of your branch. Preview links ask for a Vercel login with access to the owner's team, so test on your own computer and let the owner check the preview.

[SAFE-CHANGE-PROCESS.md](docs/SAFE-CHANGE-PROCESS.md) explains the review checklist in step 6 of that document. Work in this repository is Lane C (prototype).

## Keep the public repository safe

Anyone can read this repository, including its history, issues and PRs.

- Never commit passwords, tokens, API keys or `.env` files
- Never add real student data, such as names, roll numbers, marks or attendance. Use made-up students
- Report a security finding to the owner privately, never in an issue or PR
- Never run a script or test against the real Digii platform or XIME systems
- Keep the “Not an official XIME or Digii service” banner and the `noindex` setting on the website
- Ask the owner before you add a real person's name or photo

## Fix setup problems

| What you see | What to do |
|---|---|
| `pip` fails while building `greenlet` | Check `python --version`. Use Python 3.12 or 3.13, then create `.venv` again |
| `Executable doesn't exist` in a test run | Run `python -m playwright install chromium`. On Linux, add `--with-deps` |
| PowerShell says running scripts is disabled | Run `Set-ExecutionPolicy -Scope Process RemoteSigned`, then activate again |
| The build reports a missing native binding | Check that `node --version` is 22.12.0 or later, then run `npm ci --prefix site` |
| Port 4173 is already in use | Stop the other preview server. Vite prints the new address if it picks another port |
