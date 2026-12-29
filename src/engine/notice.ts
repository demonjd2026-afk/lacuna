/**
 * Reads a bank's message about a card. Pure functions, no network. It finds what changes,
 * when it starts and whether the message looks like a scam, then says which right applies.
 */
import { quoteIsOnPage } from './index';
export type Dir = 'up' | 'down' | 'new' | 'changed';
export interface Change { kind: 'charge' | 'benefit'; dir: Dir; quote: string; from?: string; to?: string }
export interface Warning { id: 'secret' | 'link' | 'app' | 'rush'; text: string; quote: string }
export interface Reading { changes: Change[]; starts?: Date; startsQuote?: string; warnings: Warning[]; issuer?: string }
export type Verdict = 'scam' | 'free-exit' | 'maybe' | 'benefit' | 'better' | 'unclear';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const day = (y: number, m: number, d: number) => { const t = new Date(Date.UTC(y < 100 ? 2000 + y : y, m, d)); return t.getUTCMonth() === m && t.getUTCDate() === d && t.getUTCFullYear() > 2015 && t.getUTCFullYear() < 2060 ? t : undefined; };
/** Indian dates: 1 January 2027, 01-Jan-27, January 1, 2027, 01/01/2027, 01.01.27. */
export function dates(text: string): { at: number; quote: string; date: Date }[] {
  const out: { at: number; quote: string; date: Date }[] = [], add = (m: RegExpMatchArray, d?: Date) => { if (d) out.push({ at: m.index!, quote: m[0], date: d }); };
  const name = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
  for (const m of text.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-\\/]*${name},?[\\s\\-\\/']*(\\d{4}|\\d{2})\\b`, 'gi'))) add(m, day(+m[3], MONTHS.indexOf(m[2].toLowerCase()), +m[1]));
  for (const m of text.matchAll(new RegExp(`\\b${name}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, 'gi'))) add(m, day(+m[3], MONTHS.indexOf(m[1].toLowerCase()), +m[2]));
  for (const m of text.matchAll(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b/g)) add(m, day(+m[3], +m[2] - 1, +m[1]));
  return out.sort((a, b) => a.at - b.at);
}
const MONEY = String.raw`(?:(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:%|per\s?cent))`;
const value = (s: string) => Number(s.replace(/^(?:₹|rs\.?|inr)/i, '').replace(/[^\d.]/g, ''));
const same = (a: string, b: string) => /%|cent/i.test(a) === /%|cent/i.test(b);
export function amounts(s: string): { from?: string; to?: string } {
  const pair = (re: string, flip = false) => { const m = s.match(new RegExp(re, 'i')); return m && same(m[1], m[2]) ? (flip ? { from: m[2], to: m[1] } : { from: m[1], to: m[2] }) : null; };
  const one = s.match(new RegExp(MONEY, 'i'));
  return pair(`from\\s+(${MONEY})[^.;]{0,40}?\\bto\\s+(${MONEY})`) ?? pair(`(${MONEY})\\s*(?:\\+\\s*gst\\s*)?\\(?[^\\d₹.;]{0,24}?(?:earlier|previously|currently|existing|instead of|up from|against|pehle)[^\\d₹]{0,14}(${MONEY})`, true) ?? pair(`to\\s+(${MONEY})[^.;]{0,20}?\\bfrom\\s+(${MONEY})`, true) ?? (one ? { to: one[0] } : {});
}
const CHARGE = /\b(?:fees?|charges?|finance charge|interest rate|mark-?up|surcharge|penalty|apr)\b/i;
const BENEFIT = /\b(?:reward|points?|cash-?back|\w*points|lounge|vouchers?|insurance|cover|milestone|miles|neucoins?|benefits?|offer|waiver|waived)\b/i;
const MOVE = /\b(?:revis\w*|increas\w*|hik\w*|rais\w*|chang\w*|introduc\w*|levied|levy|will (?:now )?(?:be (?:charged|applicable|payable|levied)|attract|apply|incur)|new (?:fee|charge)|from|w\.?e\.?f|effective|earlier|instead of|ho ja(?:ye|e)ga|lagega|badh\w*)\b/i;
const CUT = /\b(?:discontinu\w*|withdraw\w*|reduc\w*|remov\w*|end(?:s|ed)?|stop\w*|no longer|cap(?:ped)?|not (?:be )?(?:eligible|earn)|revis\w*|chang\w*|increas\w*)\b/i;
const DOWN = /\b(?:reduc\w*|lower\w*|decreas\w*|waiv\w*|cut)\b/i;
const ADVERT = /\b(?:avail|apply now|congratulations|pre-?approved|lifetime free|convert|pay your bill|payment (?:of|received)|thank you for)\b/i;

export const sentences = (t: string) => t.replace(/\b(rs|w\.e\.f|no|approx)\./gi, (m) => m.slice(0, -1) + '\u0001').split(/(?<=[.!;])\s+|\n+/).map((s) => s.replace(/\u0001/g, '.').trim()).filter((s) => s.length > 6);

export function settle(kind: Change['kind'], quote: string, hint?: Dir): Change {
  const { from, to } = amounts(quote);
  let dir: Dir = hint ?? 'changed';
  if (from && to) dir = value(to) > value(from) ? 'up' : value(to) < value(from) ? 'down' : 'changed';
  else if (!hint) dir = kind === 'charge' && /\b(?:increas\w*|hik\w*|rais\w*)\b/i.test(quote) ? 'up' : kind === 'charge' && DOWN.test(quote) ? 'down' : kind === 'charge' && to && /\b(?:introduc\w*|levied|levy|new (?:fee|charge)|will (?:now )?(?:be charged|be levied|be payable|attract|incur))\b/i.test(quote) ? 'new' : 'changed';
  return { kind, dir, quote, ...(from ? { from } : {}), ...(to ? { to } : {}) };
}

const NAMES: [RegExp, string][] = [[/\bhdfc/i, 'hdfc'], [/\baxis/i, 'axis'], [/\bidfc/i, 'idfc'], [/\bindus\s?ind/i, 'indusind'], [/\brbl\b/i, 'rbl'], [/\bsbi\s?card/i, 'sbicard']];
const TRUSTED = /(?:^|\.)(?:bank\.in|fin\.in|rbi\.org\.in|gov\.in|sbicard\.com)$/i;
export const links = (t: string) => [...t.matchAll(/\b(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?:\/\S*)?/gi)].filter((m) => !/@$/.test(t.slice(0, m.index)) && !/^(?:rs|no|w\.e)\./i.test(m[0]) && (/^https?:/i.test(m[0]) || /\//.test(m[0]) || /\.(?:com|in|co|net|org|io|ly|me|xyz|info|online|site|top|app|link|bank|shop|click|live)$/i.test(m[1]))).map((m) => ({ host: m[1].toLowerCase(), quote: m[0] }));

export function warnings(t: string): Warning[] {
  const out: Warning[] = [];
  for (const m of t.matchAll(/\b(?:share|enter|provide|confirm|reply with|send|give|tell|submit|verify)\b[^.;\n]{0,60}\b(?:otp|cvv|pin|password|expiry|card number)\b/gi))
    if (!/\b(?:never|not|don'?t|avoid|nobody|no one)\b[^.;\n]{0,30}$/i.test(t.slice(Math.max(0, m.index - 40), m.index))) { out.push({ id: 'secret', text: 'It asks for an OTP, PIN, CVV or card number. A bank will not ask for these in a message.', quote: m[0] }); break; }
  const bad = links(t).find((l) => !TRUSTED.test(l.host));
  if (bad) out.push({ id: 'link', text: `The link goes to ${bad.host}. RBI told banks to move their websites to addresses ending in .bank.in, so do not tap it. Open your bank’s site or app yourself.`, quote: bad.quote });
  const app = t.match(/\b[\w-]+\.apk\b|\b(?:install|download)\b[^.;\n]{0,40}\b(?:app|apk|anydesk|teamviewer)\b[^.;\n]{0,30}\b(?:avoid|stop|cancel|reverse|refund)\b/i);
  if (app) out.push({ id: 'app', text: 'It wants you to install something to stop a charge. That is a common trick.', quote: app[0] });
  const rush = t.match(/\b(?:within (?:24|12|48) hours?|immediately|today itself|last chance|will be (?:blocked|suspended|deactivated))\b/i);
  if (rush && out.length) out.push({ id: 'rush', text: 'It rushes you. A real change in charges comes with at least a month’s notice.', quote: rush[0] });
  return out;
}

const START = /(?:w\.?\s?e\.?\s?f\.?|with effect from|effective(?: from)?|starting|from|on or after|beginning|as of|on)\s*[:\-]?\s*$/i;
export function startDate(t: string) { const all = dates(t); return all.find((d) => START.test(t.slice(Math.max(0, d.at - 28), d.at))) ?? all[0]; }

export function readMessage(raw: string): Reading {
  const t = raw.normalize('NFKC').replace(/[\u2018\u2019]/g, "'").replace(/[\u2010-\u2015]/g, '-');
  const changes: Change[] = [];
  for (const s of sentences(t)) {
    if (ADVERT.test(s) && !/\b(?:revis|increas|hik)/i.test(s)) continue;
    const c = CHARGE.test(s) && MOVE.test(s), b = BENEFIT.test(s) && CUT.test(s);
    if (c && !(b && !amounts(s).to && !/\b(?:increas|hik|levied|introduc)\w*/i.test(s))) changes.push(settle('charge', s));
    else if (b) changes.push(settle('benefit', s));
  }
  const s = startDate(t), issuer = NAMES.find(([re]) => re.test(t))?.[1];
  return { changes, warnings: warnings(t), ...(s ? { starts: s.date, startsQuote: s.quote } : {}), ...(issuer ? { issuer } : {}) };
}

export function judge(r: Reading): Verdict {
  if (r.warnings.some((w) => w.id !== 'link') || (r.warnings.length && !r.changes.length)) return 'scam';
  const c = r.changes.filter((x) => x.kind === 'charge');
  if (c.some((x) => x.dir === 'up' || x.dir === 'new')) return 'free-exit';
  if (c.some((x) => x.dir === 'changed')) return 'maybe';
  if (r.changes.some((x) => x.kind === 'benefit')) return 'benefit';
  return c.length ? 'better' : 'unclear';
}

/** RBI asks for at least one month between telling you and charging you. */
export function notice(received: Date, starts: Date) {
  const m = new Date(received), d = m.getUTCDate(); m.setUTCDate(1); m.setUTCMonth(m.getUTCMonth() + 1);
  m.setUTCDate(Math.min(d, new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 0)).getUTCDate()));
  return { days: Math.round((starts.getTime() - received.getTime()) / 864e5), earliest: m, short: starts < m };
}

/** Takes out what could identify someone before a message leaves the device. */
export const mask = (t: string) => t
  .replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]').replace(/\bhttps?:\/\/\S+/gi, '[link]')
  .replace(/\b(dear|hi|hello)\s+(?!customer|card|sir|madam|valued)[^,\n]{1,40}(?=[,\n])/gi, '$1 [name]')
  .replace(/\b(?:cards?|a\/c|account|ending(?: with| in)?|no\.?|number)[\s:.\-xX*]*(?:(?:no|number|ending|with|in)\b[\s:.\-xX*]*)*\d{2,}|(?:x{2,}|\*{2,})[\s\-xX*]*\d{2,}/gi, '[card]')
  .replace(/(?<![₹\d.,])(?<!rs\.?\s?)(?<!inr\s?)(?:\+?91[\s-]?)?\d(?:[\s-]?\d){7,}\b/gi, '[number]').slice(0, 1500);

/** Keeps only words that are really in the message. Amounts and dates are then worked out from those words, never taken from the model. */
export function keepReal(got: any, text: string) {
  const list: any[] = Array.isArray(got?.changes) ? got.changes.slice(0, 6) : [];
  const real = list.filter((c) => typeof c?.quote === 'string' && c.quote.length < 400 && quoteIsOnPage(c.quote, text));
  const changes = real.map((c) => ({ kind: c.kind === 'benefit' ? 'benefit' : 'charge', direction: ['up', 'down', 'new'].includes(c.direction) ? c.direction : 'changed', quote: c.quote.trim() }));
  return { changes, start: typeof got?.start_quote === 'string' && quoteIsOnPage(got.start_quote, text) ? got.start_quote.trim() : '', dropped: list.length - real.length };
}
