/** Letter and deadline maths for the exit desk. Pure, so the tests can cover them. */
export interface LetterInput { issuer: string; kind: 'bank' | 'nbfc'; name: string; last4: string; change: string; date: string; reason: 'charges' | 'plain' }

export const parseDay = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export const longDay = (d: Date) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);

/** Skips Sundays and the second and fourth Saturday, when Indian banks are shut. Public holidays are not counted. */
export function isWorkingDay(d: Date) {
  const w = d.getUTCDay();
  if (w === 0) return false;
  if (w === 6) { const nth = Math.ceil(d.getUTCDate() / 7); return nth !== 2 && nth !== 4; }
  return true;
}
export function deadline(sent: Date, days = 7) {
  const d = new Date(sent); let n = 0;
  while (n < days) { d.setUTCDate(d.getUTCDate() + 1); if (isWorkingDay(d)) n++; }
  return d;
}
export const daysLate = (due: Date, today: Date) => Math.max(0, Math.round((today.getTime() - due.getTime()) / 864e5));

export function letter(i: LetterInput) {
  const rules = i.kind === 'bank'
    ? 'Reserve Bank of India (Commercial Banks – Credit Cards and Debit Cards: Issuance and Conduct) Directions, 2025'
    : 'Reserve Bank of India (Non-Banking Financial Companies – Credit Cards: Issuance and Conduct) Directions, 2025';
  const who = i.name.trim() || '[Your name]', card = i.last4.trim() || '[last 4 digits]';
  const why = i.reason === 'charges'
    ? `You have changed the charges on this card: ${i.change.trim().replace(/[.\s]+$/, '') || '[what changed]'}. This change is to my disadvantage, so I am closing the card.\n\nParagraph 23(7) of the ${rules} says a cardholder who closes a card because of such a change must be allowed to do so without any extra charge for closure, once dues are paid. Please do not apply a closure fee.`
    : `I no longer want this card and I am asking you to close it.`;
  return `Date: ${longDay(parseDay(i.date))}

To: Credit card closure team, ${i.issuer}

Subject: Closure of credit card ending ${card}

Please close my credit card ending ${card}.

${why}

${i.reason === 'charges' ? 'Paragraph 19 of the same Directions' : `Paragraph 19 of the ${rules}`} requires a closure request to be completed within seven working days, subject to payment of dues. If closure is delayed beyond that and nothing is outstanding, ₹500 is payable to me for each calendar day of delay.

If any amount is due, please send me the exact figure now, without waiting for the next bill, so that I can pay it.

Please confirm in writing when the card is closed, move any credit balance to my bank account, and report the closure to the credit bureaus.

Regards,
${who}`;
}
