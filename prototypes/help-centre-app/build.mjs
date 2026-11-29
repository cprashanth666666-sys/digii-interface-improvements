// Inline every <script src="src/…"> into one self-contained page: dist/index.html.
// No dependencies. Run: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'index.html'), 'utf8');
let count = 0;
const out = html.replace(/<script src="(src\/[\w.-]+\.js)"><\/script>/g, (_, rel) => {
  count++;
  const js = readFileSync(join(here, rel), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script>/* ${rel} */\n${js}\n</script>`;
});
mkdirSync(join(here, 'dist'), { recursive: true });
writeFileSync(join(here, 'dist', 'index.html'), out);
console.log(`dist/index.html: ${count} module(s) inlined, ${Math.round(out.length / 1024)} KB`);
