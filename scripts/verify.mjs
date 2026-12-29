// Proves the published findings against the live documents: npm run verify
// Fetches each issuer's PDF, compares its fingerprint, and looks for every quote on the page we cite.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extractText, getDocumentProxy } from 'unpdf';

const issuers = JSON.parse(await readFile(new URL('../src/data/issuers.json', import.meta.url), 'utf8'));
const bare = (s) => s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, '');
let bad = 0;
for (const i of issuers) {
  const res = await fetch(i.url).catch(() => null);
  const file = res?.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  if (!file || String.fromCharCode(...file.slice(0, 5)) !== '%PDF-') { console.log(`${i.name}: could not download, open it in a browser to check`); continue; }
  const same = createHash('sha256').update(file).digest('hex') === i.sha256;
  const { text } = await extractText(await getDocumentProxy(file), { mergePages: false });
  let proved = 0, picture = 0;
  for (const [rule, f] of Object.entries(i.findings)) {
    if (!f.quote) continue;
    if (bare(text[f.page - 1] ?? '').includes(bare(f.quote))) proved++;
    else if (!f.readBy.includes('text layer')) picture++;
    else { bad++; console.log(`  ${i.name} / ${rule}: quote is no longer on page ${f.page}`); }
  }
  console.log(`${i.name}: ${proved} quotes proved${picture ? `, ${picture} visible only in the page picture` : ''}${same ? '' : ', DOCUMENT HAS CHANGED since we read it'}`);
}
process.exit(bad ? 1 : 0);
