import { describe, expect, it } from 'vitest';
import { amounts, dates, judge, keepReal, links, mask, notice, readMessage } from '../src/engine/notice';
const d = (s: string) => new Date(`${s}T00:00:00Z`);
const cases: [string, string, ReturnType<typeof judge>, string?][] = [
  ['fee goes up', 'Dear Customer, the annual fee on your Axis Bank Atlas Credit Card will be revised from Rs.5,000 to Rs.10,000 w.e.f. 01-Jul-2027. T&C apply.', 'free-exit', '2027-07-01'],
  ['new fee', 'Kotak Bank: A fee of 1% will be levied on toll spends above Rs 25,000 per statement cycle effective 10 January 2027.', 'free-exit', '2027-01-10'],
  ['new before old', 'BOBCARD: Card replacement fee will be Rs. 250 (earlier Rs. 100) with effect from 05/01/2027.', 'free-exit', '2027-01-05'],
  ['increase, no numbers', 'We are increasing the late payment charges on your SBI Card from 1 February 2027.', 'free-exit', '2027-02-01'],
  ['interest rate', 'Finance charges on your RBL Bank Credit Card will change from 3.5% to 3.75% per month effective February 1, 2027.', 'free-exit', '2027-02-01'],
  ['fee goes down', 'Good news! Foreign currency markup on your HDFC Bank card is reduced from 3.5% to 2% from 1 March 2027.', 'better', '2027-03-01'],
  ['revised, no detail', 'Dear Cardholder, the schedule of charges for your IndusInd Bank Credit Card is being revised effective 15 Jan 2027. Visit indusind.bank.in for details.', 'maybe', '2027-01-15'],
  ['rewards cut', 'From 1 January 2027, 3% CashPoints on PayZapp transactions will be discontinued on your HDFC Bank UPI RuPay Credit Card.', 'benefit', '2027-01-01'],
  ['lounge', 'Complimentary airport lounge access on your IDFC FIRST card will end on 31 January 2027.', 'benefit', '2027-01-31'],
  ['Hinglish', 'Aapke Axis Bank card ka annual fee 1 April 2027 se Rs 1,499 ho jayega, pehle Rs 999 tha.', 'free-exit', '2027-04-01'],
  ['ordinary alert', 'Rs 1,250.00 spent on your Axis Bank Credit Card ending 4321 at SWIGGY on 28-12-26. Not you? Call 18004030.', 'unclear'],
  ['bill', 'Your SBI Card statement is ready. Total due Rs 8,450, minimum due Rs 423. Pay by 12 Jan 2027.', 'unclear'],
  ['scam: otp', 'HDFC Bank: Annual fee of Rs 4,999 will be charged today. To cancel, share your OTP and card number immediately.', 'scam'],
  ['scam: apk', 'Your SBI Card fee is increased to Rs 9,999. Download the SBI-Refund.apk to stop the charge.', 'scam'],
  ['scam: link only', 'Your card will be blocked. Update KYC at http://sbicard-verify.xyz/login within 24 hours', 'scam'],
];
describe('reads a bank message', () => {
  it.each(cases)('%s', (_n, text, want, starts) => {
    const r = readMessage(text); expect(judge(r)).toBe(want);
    if (starts) expect(r.starts?.toISOString().slice(0, 10)).toBe(starts);
    for (const c of r.changes) expect(text.replace(/\s+/g, ' ')).toContain(c.quote);
  });
  it('does not call safety advice a scam', () => expect(judge(readMessage('Annual fee revised from Rs 499 to Rs 999 from 1 Feb 2027. Never share your OTP or PIN with anyone.'))).toBe('free-exit'));
  it('gets old and new the right way round', () => { expect(amounts('will be Rs. 250 (earlier Rs. 100)')).toEqual({ from: 'Rs. 100', to: 'Rs. 250' }); expect(amounts('from ₹499 to ₹999')).toEqual({ from: '₹499', to: '₹999' }); });
  it('reads Indian dates', () => { for (const s of ['1 Jan 2027', '01-01-2027', '1st January, 2027', 'January 1, 2027', '01.01.27', '01/Jan/27']) expect(dates(s)[0]?.date.toISOString().slice(0, 10), s).toBe('2027-01-01'); expect(dates('31/02/2027')).toEqual([]); });
  it('counts a month, not thirty days', () => {
    expect(notice(d('2026-12-10'), d('2027-01-10')).short).toBe(false); expect(notice(d('2026-12-11'), d('2027-01-10'))).toMatchObject({ short: true, days: 30 }); expect(notice(d('2027-01-31'), d('2027-02-28')).short).toBe(false);
  });
  it('trusts bank.in and flags look-alikes', () => { const bad = (t: string) => readMessage(t).warnings.some((w) => w.id === 'link'); expect(bad('see https://www.axis.bank.in/fees')).toBe(false); expect(bad('see https://axis.bank.in.fees-help.com/x')).toBe(true); expect(bad('see http://hdfcbank.in-help.co')).toBe(true); expect(links('Pay Rs.500 by 1.2.27')).toEqual([]); });
  it('drops anything the model made up', () => {
    const text = 'Annual fee will be Rs 999 from 1 Feb 2027.', got = keepReal({ changes: [{ kind: 'charge', direction: 'up', quote: 'Annual fee will be Rs 999' }, { kind: 'charge', direction: 'up', quote: 'Late fee doubles to Rs 2,000' }], start_quote: '1 March 2027' }, text);
    expect(got).toMatchObject({ dropped: 1, start: '' }); expect(got.changes).toHaveLength(1); expect(keepReal('nonsense', text)).toEqual({ changes: [], start: '', dropped: 0 });
  });
  it('hides personal details before anything is sent', () => {
    const m = mask('Dear Ravi Kumar, card ending 4321 fee is now Rs 15000 from 1 Feb 2027. Call +91 98765 43210 or a.b@x.com, http://x.co/abc');
    for (const s of ['card 4321', 'Card no. XX4321', 'card number 4321', 'A/c XX4321', 'Card ending with 4321', '**4321', 'card ending in xx-4321']) expect(mask(`Fee on ${s} is Rs 999`), s).not.toContain('4321');
    expect(mask('Your card will be charged Rs 499 from 1 Feb 2027')).toContain('Rs 499 from 1 Feb 2027');
    for (const s of ['Ravi', '4321', '98765', 'a.b@x', 'x.co']) expect(m).not.toContain(s); expect(m).toContain('Rs 15000'); expect(m).toContain('1 Feb 2027');
  });
});
