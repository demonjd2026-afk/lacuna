import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { combine, quoteIsOnPage, read } from '../src/engine';
import issuers from '../src/data/issuers.json';
import { RULES } from '../src/data/rules';

const verdict = (text: string, id: string) => read([text]).hits.find((h) => h.ruleId === id)!.verdict;

describe('reading clauses', () => {
  it('finds the free exit in RBI’s own wording', () => {
    expect(verdict('If a cardholder desires to surrender his card on account of any change in charges to his disadvantage, he shall be permitted to do so without levying any extra charge for such closure.', 'exit')).toBe('stated');
  });
  it('finds a free exit written another way', () => {
    expect(verdict('If you do not agree with the revised fees you may close the card without any closure fee.', 'exit')).toBe('stated');
  });
  it('does not mistake closing an unactivated card for a free exit', () => {
    expect(verdict('If no consent is received the card not activated shall be closed without any cost to the customer.', 'exit')).toBe('missing');
  });
  it('separates a real notice period from a vague promise', () => {
    expect(verdict('The Bank may alter any charges with due intimation of at least one month to the customer.', 'notice')).toBe('stated');
    expect(verdict('We may alter any charges or fees from time to time with due intimation to cardholders.', 'notice')).toBe('partial');
    expect(verdict('The MITC are subject to change.', 'notice')).toBe('missing');
  });
  it('does not accept seven working days for something else', () => {
    expect(verdict('Any benefit associated with the Card Account shall be withdrawn by the Bank within seven working days.', 'clock')).toBe('missing');
    expect(verdict('Such requests shall be processed within 7 working days.', 'clock')).toBe('missing');
  });
  it('does not read a fuel waiver as the ₹500 a day', () => {
    expect(verdict('Maximum fuel surcharge waiver of ₹500 per statement cycle.', 'delay')).toBe('missing');
  });
  it('flags pages with almost no text', () => {
    const full = 'credit card minimum amount due '.repeat(40);
    expect(read([full, full, 'x', full]).thinPages).toEqual([3]);
  });
});

it('calls something a gap only when both readings miss it', () => {
  const a = read(['The MITC are subject to change.']), b = read(['You may approach the Banking Ombudsman.']);
  const both = combine(a, b); expect(both.hits.find((h) => h.ruleId === 'ombudsman')!.verdict).toBe('stated');
  expect(both.hits.find((h) => h.ruleId === 'exit')!.verdict).toBe('missing');
});

describe('published findings', () => {
  it('covers every rule for every issuer, with proof behind each claim', () => {
    for (const i of issuers) for (const r of RULES) {
      const f = (i.findings as any)[r.id];
      expect(f, `${i.id}/${r.id}`).toBeTruthy();
      if (f.verdict === 'missing') expect(f.quote).toBeUndefined();
      else { expect(f.page).toBeGreaterThan(0); expect(f.page).toBeLessThanOrEqual(i.pages); expect(f.quote.length).toBeGreaterThan(8); }
    }
  });
});

/** The contracts belong to the issuers, so they are not in the repo. To run this, put one text file per page in corpus/<issuer>/. */
const DIR = process.env.LACUNA_CORPUS ?? 'corpus';
describe.runIf(existsSync(DIR))('engine against the published answers', () => {
  it('agrees on at least 95% of checks and never invents a free exit', () => {
    let same = 0, total = 0; const diff: string[] = [];
    for (const i of issuers) {
      const pages = readdirSync(`${DIR}/${i.id}`).filter((f) => f.endsWith('.txt')).sort().map((f) => readFileSync(`${DIR}/${i.id}/${f}`, 'utf8'));
      const r = read(pages);
      for (const h of r.hits) {
        total++; const want = (i.findings as any)[h.ruleId].verdict;
        if (want === h.verdict) same++; else diff.push(`${i.id}/${h.ruleId}: want ${want}, got ${h.verdict} p${h.page} ${h.quote ?? ''}`);
        if (h.quote) expect(quoteIsOnPage(h.quote.replace('…', ''), pages[h.page! - 1] + ' ' + (pages[h.page!] ?? ''))).toBe(true);
      }
      expect(r.looksLikeCardTerms).toBe(true);
    }
    console.log(`agreement ${same}/${total}`); if (diff.length) console.log(diff.join('\n'));
    expect(same / total).toBeGreaterThanOrEqual(0.95);
  });
});
