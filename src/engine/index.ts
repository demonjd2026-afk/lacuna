/**
 * Lacuna's reader. Pure functions, no network, no model: the same code runs in the
 * visitor's browser, in the tests and in the published audit. Every "stated" result
 * carries the words it matched and the page they are on, so it can be checked by eye.
 */
import type { RuleId } from '../data/rules';

export type Verdict = 'stated' | 'partial' | 'missing';
export interface Hit { ruleId: RuleId; verdict: Verdict; page?: number; quote?: string }
export interface Report { hits: Hit[]; pages: number; words: number; thinPages: number[]; looksLikeCardTerms: boolean }

export function normalise(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/(\w)-\s*\n\s*(\w)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Letters and digits only. Used to prove a quote is really on a page. */
export const skeleton = (s: string) => normalise(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
export const quoteIsOnPage = (quote: string, page: string) => {
  const q = skeleton(quote);
  return q.length >= 8 && skeleton(page).includes(q);
};

interface Pattern { stated: RegExp[]; partial?: RegExp[]; veto?: RegExp }

const PATTERNS: Record<RuleId, Pattern> = {
  exit: {
    stated: [
      /(?:chang|revis|increas|hike)\w*[^;]{0,260}(?:clos|surrender|cancel|terminat)\w*[^.;]{0,160}without (?:levying |paying |incurring )?(?:any )?(?:extra |additional |closure )?(?:charge|fee|cost)/i,
      /change[^.;]{0,60}(?:charge|fee)[^.;]{0,120}(?:disadvantage|detriment)[^.;]{0,200}(?:surrender|clos|cancel)/i,
      /(?:surrender|clos|cancel)[^.;]{0,160}(?:disadvantage|detriment)/i,
      /(?:not (?:agree|accept|agreeable)|disagree)[^.;]{0,120}(?:chang|revis)\w*[^.;]{0,160}(?:clos|surrender|cancel)\w*[^.;]{0,80}(?:free|without)/i,
    ],
    veto: /not (?:been )?activat|consent|loan|emi\b|unsolicited/i,
  },
  notice: {
    stated: [
      /(?:chang|alter|revis|charge|fee)[^.;]{0,220}(?:(?:one|1|a) month|30 days|thirty days)(?:'s?|s')?[^.;]{0,30}(?:notice|intimation|to the c|before)/i,
      /(?:notice|intimation) of (?:at least |not less than )?(?:one month|1 month|a month|30 days|thirty days)[^.;]{0,160}(?:chang|alter|revis|charge|fee)/i,
      /(?:alter|chang|revis)[^.;]{0,200}(?:notice|intimation) of (?:at least |not less than )?(?:one month|1 month|30 days)/i,
    ],
    partial: [/(?:chang|alter|revis)[^.;]{0,200}(?:prior notice to|due (?:notice|intimation) to|prior intimation to)/i],
    veto: /without (?:any )?(?:prior )?(?:notice|intimation)|inactiv|default|discontinued\. Bank is not accepting/i,
  },
  clock: {
    stated: [
      /clos\w*[^.;]{0,140}(?:within |up to |in )?(?:seven|7)(?: \((?:seven|7)\))? working days/i,
      /(?:within|up to) (?:seven|7)(?: \((?:seven|7)\))? working days[^.;]{0,120}(?:clos)/i,
    ],
    veto: /activat|benefit associated|limit/i,
  },
  delay: {
    stated: [/clos\w*[^;]{0,260}(?:penalty of )?.{0,3}500[^.;]{0,20}per (?:calendar )?day/i, /500[^.;]{0,10}per (?:calendar )?day of delay/i],
    partial: [/delay in clos\w+[^.;]{0,260}(?:policy|framework)/i],
    veto: /fuel|surcharge/i,
  },
  link: {
    stated: [
      /https?:\/\/\S*(?:card-?clos|clos\w*-?card|surrender|cancel)\S*/i,
      /(?:terminat|clos|surrender)\w*[^;]{0,320}(?:visiting|visit)[^;]{0,60}(?:website|page) https?:\/\/\S+/i,
      /(?:clos|surrender)\w*[^.;]{0,140}(?:through|via|using|at|on)(?: the)? (?:below |following )?link/i,
      /other action ?> ?card closure/i,
      /clos(?:e|ing|ure)\b[^.;]{0,40}credit card[^.;]{0,80}(?:https?:\/\/|www\.)\S+/i,
    ],
    veto: /disclos|foreclos|block the credit card/i,
  },
  contact: {
    stated: [
      /(?:clos|surrender|terminat|cancel)\w*[^;]{0,260}(?:e-?mail|helpline|phone banking|calling|call our|customer care|ivr)/i,
    ],
    veto: /foreclos|bank may (?:also )?terminat|auto-?debit/i,
  },
  unused: {
    stated: [
      /not (?:been )?used[^.;]{0,60}(?:one year|1 \(one\) year|a year|365 days|12 months)/i,
      /(?:non-?usage|inactiv)\w*[^.;]{0,80}(?:one year|1 year|365 days|12 months)[^.;]{0,120}clos/i,
    ],
  },
  free: {
    stated: [
      /interest[ -]{0,3}free[^.;]{0,200}(?:suspend|lost|not applicable|not available|only if all previous)/i,
      /free of interest[^.;]{0,120}(?:only )?if all previous/i,
      /(?:lose|loss of|forfeit)[^.;]{0,60}interest[ -]{0,3}free/i,
    ],
  },
  ombudsman: { stated: [/ombudsman/i, /cms\.rbi\.org\.in/i] },
  officer: { stated: [/(?:nodal|grievance redressal|grievance) offic(?:er|ial)/i] },
};

const CONTENTS_LINE = /\.{6,}/;

function clip(page: string, at: number, len: number): string {
  const from = Math.max(0, page.lastIndexOf(' ', Math.max(0, at - 30)) + 1);
  const hardEnd = Math.min(page.length, at + Math.max(len, 60) + 30);
  const to = page.indexOf(' ', hardEnd) === -1 ? page.length : page.indexOf(' ', hardEnd);
  const s = page.slice(from, to).trim();
  return s.length > 260 ? s.slice(0, s.lastIndexOf(' ', 257)) + '…' : s;
}

function find(pages: string[], res: RegExp[], veto?: RegExp) {
  for (const re of res) {
    for (let i = 0; i < pages.length; i++) {
      const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
      for (const m of pages[i].matchAll(g)) {
        if (veto?.test(m[0]) || CONTENTS_LINE.test(m[0])) continue;
        return { page: i + 1, quote: clip(pages[i], m.index, m[0].length) };
      }
    }
  }
  return null;
}

/** A sentence can start on one page and end on the next, so look across each page break too. */
function findAcrossBreaks(pages: string[], res: RegExp[], veto?: RegExp) {
  for (let i = 0; i < pages.length - 1; i++) {
    if (!pages[i] || !pages[i + 1]) continue;
    const tail = pages[i].slice(-400);
    const hit = find([`${tail} ${pages[i + 1].slice(0, 400)}`], res, veto);
    if (hit) return { page: i + 1, quote: hit.quote };
  }
  return null;
}

export function read(rawPages: string[]): Report {
  const pages = rawPages.map(normalise);
  const counts = pages.map((p) => (p ? p.split(' ').length : 0));
  const words = counts.reduce((a, b) => a + b, 0);
  const typical = [...counts].sort((a, b) => a - b)[Math.floor(counts.length / 2)] ?? 0;
  const thinPages = counts.flatMap((c, i) => (c < Math.max(12, typical * 0.12) ? [i + 1] : []));
  const all = pages.join(' ');
  const hits = (Object.keys(PATTERNS) as RuleId[]).map((ruleId): Hit => {
    const { stated, partial, veto } = PATTERNS[ruleId];
    const s = find(pages, stated, veto) ?? findAcrossBreaks(pages, stated, veto);
    if (s) return { ruleId, verdict: 'stated', ...s };
    const p = partial && (find(pages, partial, veto) ?? findAcrossBreaks(pages, partial, veto));
    if (p) return { ruleId, verdict: 'partial', ...p };
    return { ruleId, verdict: 'missing' };
  });
  return {
    hits, pages: pages.length, words, thinPages,
    looksLikeCardTerms: words > 800 && /credit card/i.test(all) && /minimum amount due|cash advance|finance charge/i.test(all),
  };
}

const RANK: Record<Verdict, number> = { missing: 0, partial: 1, stated: 2 };
/** Two readings of one document. A point is a gap only if both readings missed it. */
export function combine(a: Report, b: Report): Report {
  return { ...a, words: Math.max(a.words, b.words), thinPages: a.thinPages.filter((p) => b.thinPages.includes(p)),
    hits: a.hits.map((h, i) => (RANK[b.hits[i].verdict] > RANK[h.verdict] ? b.hits[i] : h)) };
}
