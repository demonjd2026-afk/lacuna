import raw from './issuers.json';
import { RULES, type Rule, type RuleId } from './rules';
import type { Verdict } from '../engine';
export interface Finding { verdict: Verdict; page?: number; quote?: string; readBy?: string[]; note?: string }
export interface Issuer {
  id: string; name: string; kind: 'bank' | 'nbfc'; version: string; url: string; pages: number; sha256: string; readOn: string;
  words: { textLayer: number; ocr: number };
  close: { email: string; phone: string; link: string; path: string };
  findings: Record<RuleId, Finding>;
}
export const issuers = raw as unknown as Issuer[];
export const count = (i: Issuer, v: Verdict) => RULES.filter((r) => i.findings[r.id].verdict === v).length;
export const missing = (i: Issuer): Rule[] => RULES.filter((r) => i.findings[r.id].verdict === 'missing');
export const totals = { checks: issuers.length * RULES.length, missing: issuers.reduce((n, i) => n + count(i, 'missing'), 0), noExit: issuers.filter((i) => i.findings.exit.verdict === 'missing').length };
export const pageLink = (i: Issuer, page?: number) => (page ? `${i.url}#page=${page}` : i.url);
export const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
