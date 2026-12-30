<p align="center">
  <a href="https://youtu.be/0R7zvpBcXiw"><img src="docs/demo.webp" alt="Lacuna. One sentence is missing: six card contracts, 277 pages, none tell you this. Watch the demo, 2 minutes 37 seconds." width="100%"></a>
</p>

<h1 align="center">Lacuna</h1>

<p align="center"><b>Find what your credit card contract left out.</b></p>

<p align="center">
  <a href="https://lacuna.jayanthdolai.workers.dev"><img alt="Open the live app" src="https://img.shields.io/badge/Open_the_live_app-ffcf70?style=for-the-badge&logo=cloudflare&logoColor=0c0e2b"></a>
  <a href="https://youtu.be/0R7zvpBcXiw"><img alt="Watch the demo" src="https://img.shields.io/badge/Watch_the_demo-ff4a2e?style=for-the-badge&logo=youtube&logoColor=white"></a>
  <a href="https://lacuna.jayanthdolai.workers.dev/scoreboard"><img alt="See the scoreboard" src="https://img.shields.io/badge/See_the_scoreboard-4a50c9?style=for-the-badge"></a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-ff8238"></a>
  <img alt="Built with Astro 7" src="https://img.shields.io/badge/Astro-7-8f97ff">
  <img alt="Runs on Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-ffcf70">
  <img alt="Tested with Vitest" src="https://img.shields.io/badge/tests-Vitest-4a50c9">
  <img alt="Made for IRYS Presents Prove and Build" src="https://img.shields.io/badge/IRYS-Prove%20%26%20Build-ff4a75">
</p>

<p align="center">
  <a href="#the-missing-sentence">Finding</a> ·
  <a href="#what-you-can-do-with-it">Product</a> ·
  <a href="#how-it-avoids-being-wrong">Method</a> ·
  <a href="#how-it-is-built">Architecture</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="#privacy-and-security">Privacy</a>
</p>

## The missing sentence

When your bank raises your card charges, RBI's paragraph 23(7) gives you two things:

1. At least a month's notice.
2. The right to close the card **with no extra closure charge**, if the change leaves you worse off. You still pay what you owe.

I checked the card terms of six Indian issuers, 277 pages in all. **None of them mentions the second one.**

<p align="center"><a href="https://lacuna.jayanthdolai.workers.dev/scoreboard"><img src="docs/scoreboard.webp" alt="Scoreboard of ten points across six issuers. The right to leave free is left out by all six. The full table is below." width="100%"></a></p>

<details>
<summary><b>See the results as a table</b></summary>
<br>

| Issuer | Leave free | Month's notice | 7-day closure | ₹500 a day | Closure link | Left out, of 10 |
|---|---|---|---|---|---|---|
| HDFC Bank | **No** | Yes | Yes | Yes | Yes | 1 |
| Axis Bank | **No** | Yes | No | No | No | 5 |
| IDFC FIRST Bank | **No** | Partly | No | Partly | Yes | 3 |
| IndusInd Bank (premium cards) | **No** | No | Yes | Yes | No | 3 |
| RBL Bank | **No** | No | No | No | Yes | 4 |
| SBI Card | **No** | Partly | No | No | No | 5 |

The other gaps: Axis Bank and SBI Card leave out the RBI Ombudsman, and IDFC FIRST Bank leaves out what happens to an unused card.

</details>

> [!NOTE]
> "Left out" means it wasn't in that issuer's Most Important Terms and Conditions on 29 December 2026. It doesn't mean the issuer broke a rule, and the point may be written in another document.

## See it work

Type or paste the message your bank sent. The answer builds as you go.

<p align="center"><a href="https://lacuna.jayanthdolai.workers.dev/alert"><img src="docs/fee-alert.gif" alt="A made-up fee message is typed in. Lacuna answers that you can leave free, and that 11 days' notice is shorter than the month RBI asks for." width="100%"></a></p>

## What you can do with it

<table>
<tr>
<td width="50%" valign="top">
<a href="https://lacuna.jayanthdolai.workers.dev/alert"><img src="docs/screen-alert.webp" alt="Fee alert showing You can leave free" width="100%"></a>
<h3>Fee alert</h3>
Paste a bank message. See what is changing, whether you got a month's notice, whether it looks like a scam, and whether you can leave free.
</td>
<td width="50%" valign="top">
<a href="https://lacuna.jayanthdolai.workers.dev/scoreboard"><img src="docs/screen-board.webp" alt="Scoreboard with a quote from HDFC Bank's terms" width="100%"></a>
<h3>Scoreboard</h3>
Compare six issuers on ten points. Select any mark to read the exact words and open the bank's own page.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://lacuna.jayanthdolai.workers.dev/check"><img src="docs/screen-check.webp" alt="Check my card showing three of ten points not found in a made-up sample" width="100%"></a>
<h3>Check my card</h3>
Drop in any card's terms. The PDF is read inside your browser and never uploaded. No PDF to hand? Try the made-up sample.
</td>
<td width="50%" valign="top">
<a href="https://lacuna.jayanthdolai.workers.dev/exit"><img src="docs/screen-exit.webp" alt="Exit desk writing a closure letter" width="100%"></a>
<h3>Exit desk</h3>
Get a closure letter with the right RBI paragraph in it. Then track the seven working days, and the ₹500 a day due after that if you owe nothing.
</td>
</tr>
</table>

There is also a quick search (<kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>⌘</kbd> <kbd>K</kbd>) and a watch list for changes to an issuer's terms. Watch list sign-ups are open, but alerts aren't running yet.

## How it avoids being wrong

You can point at a sentence that exists. You can't point at one that doesn't. So most of the work went into not inventing gaps.

| Safeguard | What it does |
|---|---|
| **Every page is read twice** | Once as text, once as a picture. IndusInd's PDF stores 3,685 words but shows 7,481. Text alone would have reported five gaps there. The real number is three. |
| **Every yes has proof** | Each quote must be on the page it cites. `npm run verify` checks them against the banks' live PDFs. |
| **AI points, code decides** | Fee alert works without AI. If you ask for the AI reader, an open model may only copy words out of your message. Quotes that aren't really there are dropped, and ordinary code works out the dates, amounts and answer. |
| **Search never changes a result** | A small open model can find the closest passage by meaning, and leaves the judging to you. |
| **It admits its limits** | If a PDF hides its words inside pictures, the checker tells you not to rely on the result until the second reading is done. |

> [!IMPORTANT]
> The checker agrees with the published findings on 60 of 60 checks, but its patterns were tuned on those same six documents. Treat that as a regression test, not as accuracy on new contracts.

**AI used:** Claude read the contracts, drafted the findings and wrote most of the code. That is why every quote links to a page you can check. Found a point I missed? [Open an issue](https://github.com/demonjd2026-afk/lacuna/issues) with the page number.

## How it is built

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture-dark.png">
  <img src="docs/architecture.png" alt="Lacuna architecture. Three inputs flow to three answers: six card terms are audited before release into the scoreboard, your card's PDF is checked in your browser into a card report, and a bank message is read in your browser into an answer, a letter and a clock. Cloudflare is used only for the optional AI reader, sign-ups and daily counts." width="100%">
</picture>

Read it left to right: three things go in, three answers come out.

- **Your browser does the reading.** Pages are static, so checking a PDF costs the server nothing, however many people use it.
- **AI never makes the decision.** The optional AI reader gets a masked message and may only copy words out. Anything not in your message is dropped before ordinary code decides.
- **There is one small database.** It holds watch list emails, daily totals and anonymous limit counts.

<details>
<summary><b>Where each part lives</b></summary>
<br>

| Part | Code | Runs on |
|---|---|---|
| Contract checker | `src/engine/index.ts` | Browser, tests |
| Bank message reader | `src/engine/notice.ts` | Browser |
| Findings and rules | `src/data` | Built into static pages |
| Second reading | `src/scripts/ocr.ts` | Browser, Tesseract.js |
| Search by meaning | `src/scripts/semantic.ts` | Browser, `bge-small-en-v1.5` |
| Letter and deadlines | `src/scripts/exit.ts` | Browser |
| Optional AI reader | `src/pages/api/read.ts` | Cloudflare Workers AI, `gpt-oss-120b` |
| Sign-ups and daily counts | `src/pages/api` | Cloudflare Workers, D1 |

The browser models are served from this site, not from a third party.

</details>

## Run it

Needs Node 22 or later.

```bash
git clone https://github.com/demonjd2026-afk/lacuna.git
cd lacuna
npm install
npm run db:local   # sets up the local database
npm run dev        # starts the site
npm test           # runs the tests
```

## Privacy and security

- **Your files stay with you.** PDFs, letters and closure dates never leave your device.
- **Messages stay too, unless you press "Ask the AI reader".** Then names, card digits, phone numbers, emails and links are removed, the rest goes to Cloudflare Workers AI, and nothing is kept.
- **The server stores very little:** an email and issuer if you join the watch list, plus daily counts.
- **No outside scripts.** A content policy blocks them on every page, and your browser makes no requests to other sites.
- **Limits without tracking.** Daily limits use 65,536 shared buckets, so no address is stored.
- **Dependencies:** `npm audit` found no known vulnerabilities on 30 December 2026.

## Licence

[MIT](LICENSE). The card terms belong to their issuers, and this repo holds short quotes and links, not copies. Bundled models and readers are listed in [THIRD_PARTY.md](THIRD_PARTY.md). Icons are from [Lucide](https://lucide.dev) and [Tabler](https://tabler.io/icons).

This is information, not legal advice. Lacuna isn't connected to RBI or any card issuer.

<p align="center">
  <br>
  Built by <a href="https://www.linkedin.com/in/jayanth-dolai-7b115213a/"><b>Jayanth Dolai</b></a> for <b>IRYS Presents Prove &amp; Build</b>
  <br><br>
  <a href="https://lacuna.jayanthdolai.workers.dev"><b>Read what your contract left out</b></a>
</p>
