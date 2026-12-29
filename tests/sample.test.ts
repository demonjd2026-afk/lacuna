import { readFile } from 'node:fs/promises';
import { extractText, getDocumentProxy } from 'unpdf';
import { expect, it } from 'vitest';
import { read } from '../src/engine';

it('reads the made-up sample the way it was written', async () => {
  const pdf = await getDocumentProxy(new Uint8Array(await readFile('public/sample-card-terms.pdf')));
  const r = read((await extractText(pdf, { mergePages: false })).text);
  expect(r.looksLikeCardTerms).toBe(true);
  expect(r.hits.filter((h) => h.verdict !== 'stated').map((h) => h.ruleId).sort()).toEqual(['delay', 'exit', 'link']);
});

it('finds a sentence that is split by a page break', () => {
  const r = read(['Pay all dues first. The card will be closed within seven', 'working days of the request.']);
  expect(r.hits.find((h) => h.ruleId === 'clock')).toMatchObject({ verdict: 'stated', page: 1 });
});
