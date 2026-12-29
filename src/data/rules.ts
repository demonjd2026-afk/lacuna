/**
 * The ten checks. `basis` matters: RBI says card terms *should contain* some items
 * (paragraph 91 for banks, 85 for non-banks). Others are rights you hold whether or
 * not the terms repeat them. The site never treats the second kind as a breach.
 */
export type RuleId =
  | 'exit' | 'notice' | 'clock' | 'delay' | 'link'
  | 'contact' | 'unused' | 'free' | 'ombudsman' | 'officer';

export interface Rule {
  id: RuleId;
  short: string;
  title: string;
  gives: string;
  why: string;
  basis: 'right' | 'contents';
  para: { bank: string; nbfc: string };
}

export const RBI = {
  bank: {
    name: 'RBI (Commercial Banks – Credit Cards and Debit Cards: Issuance and Conduct) Directions, 2025',
    url: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13155',
    updated: 'Updated as on 1 October 2026',
  },
  nbfc: {
    name: 'RBI (Non-Banking Financial Companies – Credit Cards: Issuance and Conduct) Directions, 2025',
    url: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12956',
    updated: 'Issued 28 November 2025',
  },
} as const;

export const RULES: Rule[] = [
  { id: 'exit', short: 'Free exit', title: 'You can leave free when charges go up',
    gives: 'If a change in charges leaves you worse off, you can close the card without paying anything extra for closing it. You still clear what you owe.',
    why: 'It is the one moment the bank changes the deal and you get to say no.',
    basis: 'right', para: { bank: '23(7)', nbfc: '23(7)' } },
  { id: 'notice', short: 'Notice period', title: 'A month’s notice before charges change',
    gives: 'Changes in charges apply only going forward, and only after at least one month’s notice.',
    why: 'Without the date, you cannot tell whether a new fee came too soon.',
    basis: 'right', para: { bank: '23(7)', nbfc: '23(7)' } },
  { id: 'clock', short: 'Seven-day closure', title: 'Closure within seven working days',
    gives: 'Once your dues are paid, a closure request must be completed within seven working days.',
    why: 'A card that stays open can keep collecting fees.',
    basis: 'right', para: { bank: '19', nbfc: '19' } },
  { id: 'delay', short: '₹500 a day', title: '₹500 a day if closure runs late',
    gives: 'If closure takes longer than seven working days and you owe nothing, you are due ₹500 for every calendar day of delay.',
    why: 'You have to know about it to ask for it.',
    basis: 'contents', para: { bank: '19 and 91(7)(iii)', nbfc: '19 and 85(7)(iii)' } },
  { id: 'link', short: 'Closure link', title: 'A direct way to close the card online',
    gives: 'The terms should give a link, on the issuer’s website, that is only for closing a card.',
    why: 'Closing should not need a phone queue.',
    basis: 'contents', para: { bank: '91(5)(ii)', nbfc: '85(5)(ii)' } },
  { id: 'contact', short: 'Closure contacts', title: 'Who to contact to close the card',
    gives: 'The terms should name the email, phone or IVR you can use to start closure.',
    why: 'A named channel gives you proof of when you asked.',
    basis: 'contents', para: { bank: '91(5)(iii)', nbfc: '85(5)(iii)' } },
  { id: 'unused', short: 'Unused cards', title: 'What happens to a card unused for a year',
    gives: 'The terms should explain how a card is closed when it has not been used for more than one year.',
    why: 'Old cards in a drawer still carry annual fees.',
    basis: 'contents', para: { bank: '91(5)(iv)', nbfc: '85(5)(iv)' } },
  { id: 'free', short: 'Interest-free trap', title: 'When you lose the interest-free period',
    gives: 'The terms must explain that the interest-free period stops if any of last month’s bill is unpaid.',
    why: 'Pay ₹100 less than the full bill and new purchases start costing interest.',
    basis: 'contents', para: { bank: '23(3)', nbfc: '23(3)' } },
  { id: 'ombudsman', short: 'RBI Ombudsman', title: 'Your route to the RBI Ombudsman',
    gives: 'If the issuer rejects your complaint, or does not reply in 30 days, you can take it to the RBI Ombudsman.',
    why: 'It is free, and it is outside the bank.',
    basis: 'right', para: { bank: '85', nbfc: '79' } },
  { id: 'officer', short: 'Grievance officer', title: 'A named grievance contact',
    gives: 'The terms should give contact details for the official who handles grievances.',
    why: 'Escalation works when it goes to a person.',
    basis: 'contents', para: { bank: '91(3)(vi)', nbfc: '85(3)(vi)' } },
];

export const ruleById = Object.fromEntries(RULES.map((r) => [r.id, r])) as Record<RuleId, Rule>;
