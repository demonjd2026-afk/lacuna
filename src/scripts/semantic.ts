/**
 * Second look. A small open model from Hugging Face runs inside the browser and ranks
 * passages by meaning, for clauses worded in ways the patterns do not expect. It only
 * points at passages for a person to read. It never changes a verdict.
 */
import type { RuleId } from '../data/rules';
import { normalise } from '../engine';

const MODEL = 'Xenova/bge-small-en-v1.5';
const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5';
const ASK: Record<RuleId, string> = {
  exit: 'The cardholder may close the card with no closure fee because the bank increased its charges.',
  notice: 'The bank will give at least one month of notice before changing fees and charges.',
  clock: 'A request to close the credit card will be completed within seven working days.',
  delay: 'The bank pays the customer 500 rupees per day if it is late in closing the card.',
  link: 'Use this website link to submit a request to close your credit card.',
  contact: 'To close your card, email or call us at these contact details.',
  unused: 'A card not used for more than one year will be closed after informing the cardholder.',
  free: 'The interest-free period is lost if the previous bill was not paid in full.',
  ombudsman: 'You can take an unresolved complaint to the RBI Ombudsman.',
  officer: 'Write to the grievance redressal officer to escalate a complaint.',
};
export interface Near { ruleId: RuleId; page: number; text: string; score: number }

export function passages(pages: string[], size = 60, step = 40) {
  const out: { page: number; text: string }[] = [];
  pages.forEach((p, i) => { const w = normalise(p).split(' '); for (let a = 0; a < w.length; a += step) { const t = w.slice(a, a + size).join(' '); if (t.length > 80) out.push({ page: i + 1, text: t }); if (a + size >= w.length) break; } });
  return out;
}

export async function secondLook(pages: string[], rules: RuleId[], tell: (s: string) => void): Promise<Near[]> {
  tell('Fetching the reading model (about 34 MB, once)');
  const { pipeline } = await import(/* @vite-ignore */ LIB);
  const embed = await pipeline('feature-extraction', MODEL, { dtype: 'q8' });
  const ps = passages(pages), vecs: number[][] = [];
  for (let i = 0; i < ps.length; i += 16) {
    tell(`Reading for meaning: ${Math.min(100, Math.round((i / ps.length) * 100))}%`);
    vecs.push(...(await embed(ps.slice(i, i + 16).map((p) => p.text), { pooling: 'cls', normalize: true })).tolist());
    await new Promise((r) => setTimeout(r));
  }
  const q: number[][] = (await embed(rules.map((r) => `Represent this sentence for searching relevant passages: ${ASK[r]}`), { pooling: 'cls', normalize: true })).tolist();
  return rules.map((ruleId, n) => {
    let best = 0, score = -1;
    vecs.forEach((v, i) => { let s = 0; for (let k = 0; k < v.length; k++) s += v[k] * q[n][k]; if (s > score) { score = s; best = i; } });
    return { ruleId, score, ...ps[best] };
  });
}
