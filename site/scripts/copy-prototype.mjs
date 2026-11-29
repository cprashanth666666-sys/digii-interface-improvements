// Copy the built prototype into the website and make it safe to host on its own:
// a proper HTML document (standards mode, lang), noindex, a visible "not official" banner,
// and an optional ?demo=1 clock so the timetable is never empty on a weekend.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', '..', 'prototypes', 'help-centre-app', 'dist', 'index.html');
const out = join(here, '..', 'public', 'prototype', 'index.html');
let body = readFileSync(src, 'utf8');

const head = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Student design-thinking prototype of a college student portal. Sample data only.">
<script>
  /* ?demo=1 pins the sample week (Monday 30 Nov 2026, 09:30 IST) so every screen has content. */
  if (/[?&]demo=1(&|$)/.test(location.search)) window.DIGII_NOW = '2026-11-30T09:30:00+05:30';
</script>
`;
const banner = `<div role="note" style="background:#FEF3C7;color:#78350F;font:500 13px/1.4 system-ui,sans-serif;padding:8px 16px;text-align:center;border-bottom:1px solid #F59E0B">
Student design-thinking prototype · Sample data · Not an official XIME or Digii service ·
<a href="/" style="color:inherit;font-weight:600">About this project</a></div>
`;

if (!/^<title>/.test(body.trimStart())) throw new Error('Unexpected prototype file start; expected <title>.');
// The prototype starts with <title> and <style>; everything up to its first markup <div class="top"> is head content.
const split = body.indexOf('<div class="top">');
if (split === -1) throw new Error('Could not find the prototype top bar.');
const page = head + body.slice(0, split) + '</head>\n<body>\n' + banner + body.slice(split) + '\n</body>\n</html>\n';

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page);
console.log(`public/prototype/index.html written (${Math.round(page.length / 1024)} KB)`);
