<p align="center"><img src="public/og.png" alt="Lacuna: your card contract has holes in it" width="100%"></p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-ff8238">
  <img alt="Astro" src="https://img.shields.io/badge/Astro-7-8f97ff">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-ffcf70">
  <img alt="Tests: Vitest" src="https://img.shields.io/badge/tests-Vitest-4a50c9">
  <img alt="IRYS Prove and Build" src="https://img.shields.io/badge/IRYS-Prove%20%26%20Build-ff4a75">
</p>

# Lacuna

**Find what your contract left out.**

When an Indian bank raises its credit card charges, RBI lets you close the card without paying a closure fee. We read the card terms of six issuers. **None of them mentions it.**

Lacuna checks card terms against ten points in RBI's card rules, shows the page behind every finding, and writes the closure letter.

## What we found

Read on 29 December 2026, across 277 pages.

| Issuer | Free exit | Notice period | Seven-day closure | ₹500 a day | Closure link | Left out, of 10 |
|---|---|---|---|---|---|---|
| HDFC Bank | No | Yes | Yes | Yes | Yes | 1 |
| Axis Bank | No | Yes | No | No | No | 5 |
| IDFC FIRST Bank | No | Partly | No | Partly | Yes | 3 |
| IndusInd Bank (premium cards) | No | No | Yes | Yes | No | 3 |
| RBL Bank | No | No | No | No | Yes | 4 |
| SBI Card | No | Partly | No | No | No | 5 |

"No" means we did not find it in that issuer's Most Important Terms and Conditions. It does not mean the issuer broke a rule, and the point may be covered in another document.

## What it does

- **Scoreboard.** Every issuer against every point. Select a mark to see the quote and open the page.
- **By point.** The same checks turned round, so you can see which rights go missing most often.
- **Quick search.** Press Ctrl+K or ⌘K to jump to any issuer, rule or page.
- **Check my card.** Drop in any card's terms PDF. It is read inside your browser and never uploaded. No PDF to hand? **Try a sample** uses a made-up card.
- **Fee alert.** Paste a message from your bank. It finds what is changing, checks you got a month's notice, spots scam signs and says whether you can leave free.
- **Exit desk.** Writes a closure letter that quotes the right paragraph, then counts seven working days and the ₹500 a day due after that.
- **Watch list.** Leave an email to hear when an issuer's terms change. Sign-ups are open; alerts are not running yet.

## How it avoids being wrong

You can point at a sentence that exists. You cannot point at one that does not, so most of the work went into not inventing gaps.

1. **Two readings.** Each page is read as text and again as a picture. IndusInd's PDF stores 3,685 words but shows 7,481. A gap counts only if both readings miss it.
2. **Proof.** Every quote must be on the page it cites. `npm run verify` checks this against the live PDFs.
3. **Honest limits.** The checker spots PDFs that draw words as shapes, and says not to rely on the result until the second reading is done.
4. **AI points, code decides.** Fee alert works without AI. If you ask for the AI reader, an open model (`gpt-oss-120b` on Cloudflare) may only copy out words from the message. We drop any quote that is not really there, and our own code works out amounts, dates and the answer.
5. **No model decides alone.** An open Hugging Face model (`bge-small-en-v1.5`) can search by meaning and show the closest passage. It never changes a verdict.

On these six documents the engine agrees with our published answers on 60 of 60 checks. Its patterns were tuned on the same documents, so treat that as a regression test, not as accuracy on new ones.

## AI used

Claude read the contracts, drafted the findings and wrote most of the code. The safeguard is that every quote can be checked against the issuer's own page. If you find a point we missed, open an issue with the page number.

## How it is built

![Lacuna architecture: an audit before release, checks in the visitor's browser, and two small endpoints on Cloudflare](docs/architecture.png)

| Part | Where | Runs on |
|---|---|---|
| Rule engine | `src/engine` | Browser, tests |
| Findings and rules | `src/data` | Built into static pages |
| Second reading, search by meaning | `src/scripts/ocr.ts`, `semantic.ts` | Browser, with models served from this site |
| 3D cards, ribbed glass, bending text | `src/components/Card3D.astro`, `src/scripts/flute.ts`, `void.ts` | Browser (CSS 3D, WebGL) |
| Bank message reader | `src/engine/notice.ts` | Browser |
| Optional AI reader | `src/pages/api/read.ts` | Cloudflare Workers AI |
| Letter and deadline maths | `src/scripts/exit.ts` | Browser |
| Sign-ups and daily counts | `src/pages/api` | Cloudflare Workers, D1 |

Pages are static and served from Cloudflare's edge. Reading a PDF costs the server nothing, because the visitor's browser does the work.

Icons are from [Lucide](https://lucide.dev) (ISC).

## Run it

Needs Node 22 or later.

```bash
npm install
npm run db:local
npm run dev
npm test
```

## Privacy

PDFs, letters and closure dates stay on your device. So do messages you paste into Fee alert, unless you press "Ask the AI reader". Then we remove names, card digits, phone numbers, emails and links, send the rest to Cloudflare Workers AI, and keep nothing. The server stores an email and issuer if you join the watch list, and daily counts of checks and AI readings. Nothing else.

## Security

- Every page has a content policy that blocks scripts from anywhere else. Your browser makes no requests to other sites; the models it runs are in this repo.
- Sign-ups accept same-site requests only, have an exact daily limit per visitor, and use bound database queries. The limit is kept in one of 65,536 shared buckets for the day, so no address is stored.
- `npm audit` reports no known vulnerabilities as of 30 December 2026.

## Licence

MIT. The card terms belong to their issuers; this repo holds short quotes and links, not copies. Bundled models and readers are listed in [THIRD_PARTY.md](THIRD_PARTY.md). This is information, not legal advice. Lacuna is not connected to RBI or any card issuer.
