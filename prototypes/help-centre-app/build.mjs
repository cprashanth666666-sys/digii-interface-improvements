// Inline every <script src="src/…"> into one self-contained page: dist/index.html.
// No dependencies. Run: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'index.html'), 'utf8');
let count = 0;
let out = html.replace(/<script src="(src\/[\w.-]+\.js)"><\/script>/g, (_, rel) => {
  count++;
  const js = readFileSync(join(here, rel), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script>/* ${rel} */\n${js}\n</script>`;
});
// Data files: <script src="data/x.json" data-global="NAME"></script> becomes window.NAME = <json>;
let data = 0;
out = out.replace(/<script src="(data\/[\w.-]+\.json)" data-global="(\w+)"><\/script>/g, (_, rel, name) => {
  data++;
  const json = JSON.stringify(JSON.parse(readFileSync(join(here, rel), 'utf8'))).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\u0021--');
  return `<script>/* ${rel} */
window.${name} = ${json};
</script>`;
});
mkdirSync(join(here, 'dist'), { recursive: true });
writeFileSync(join(here, 'dist', 'index.html'), out);
console.log(`dist/index.html: ${count} module(s) and ${data} data file(s) inlined, ${Math.round(out.length / 1024)} KB`);
