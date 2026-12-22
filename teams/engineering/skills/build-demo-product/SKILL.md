---
name: build-demo-product
description: Turn a verified paper method into a finished product with a landing page and a working app that does the paper's real use cases for a non-expert. Use for the product stage of a paper-to-app job.
---

# Build a demo product

It will be shown live to people who have not read the paper. It must look finished, and everything on it must be true.

Work from `docs/USECASES.md`, `docs/CONTRACT.md` and `docs/REQUESTS.md`. Open the paper only at a section they cite.

## Design first: `docs/DESIGN.md`
- The promise, the audience and the one key interaction, from the contract.
- For each use case, the path from the user's own input to a result they can act on.
- One visual idea drawn from the subject itself, in one sentence. If it would suit any other product, choose again.
- Tokens before pages: one accent, tinted neutrals, a short type and spacing scale, a font that renders the owner's language well and ships with the app or the system.
- Avoid the stock look: purple gradients, glass cards, three identical icon cards, emoji as icons, everything centred.

## Landing page
In this order, and only what earns its place: the promise with the real method running small beside it; the problem through one everyday example; how it works in 3-4 steps drawn from real output; one or two true numbers with their source; what it does not do; a way into the app and a link to the paper.
Never add testimonials, customer logos, user counts, prices or a sign-up form.

## App
- Opens on a finished, interesting example, never an empty form. Offer an easy, a surprising and a hard example, and accept the user's own input.
- Does every use case for real, from the user's own files or text to a result they can act on. The picture of the algorithm supports this; it does not replace it.
- Runs the verified method, imported from the method stage. No second implementation, no canned answers.
- One plain sentence says the result. An answer that says "best", "at least" or "impossible" names beside it what it rests on: the source, and whether we checked it ourselves. The picture shows where it comes from, and a step view shows how the method got there.
- The explanation uses the result on screen: for the match, route or score the user is looking at, show the evidence that produced it. The paper's own example is an extra, never the main explanation.
- Text describing a result is computed from that result. Test it on an input that gives the opposite outcome and on one of each kind the method treats differently. In a comparison, check the direction: "longer", "fewer" and "more than" must be true of every value on screen.
- When the input changes or is invalid, the old result goes away or is clearly marked as old. An error message above a stale answer is a fault.
- "Clear all" clears everything, including anything loaded with an example.
- Designed states for empty, invalid, too large, no result and working, each saying what to do next.
- User text is always inserted as text, never as HTML. Say where the input is processed.
- Works by keyboard, with visible focus, 4.5:1 contrast and 44px touch targets.
- Technical terms and formulas appear only in a separate section for experts: not on the landing page, in result sentences or in the explanation.
- Say clearly which results are the paper's and which are ours. "The original paper" means only the source paper, with its link.
- The key interaction and its result fit on one 1440x900 screen without scrolling. On a phone the result comes right after the input.
- Works offline: no CDN and no outside request.

## Before handing back
1. Script the repeatable checks once and run them with one command that prints only failures and totals: every page opens at 1440x900, 768x1024 and 390x844, screenshots go to `docs/screenshots/`, no console errors, no sideways scroll.
2. Look at every screenshot of the final version. After a small fix, retake and look at only the screens it changed.
3. Finish every use case with your own input. Then use all examples, an invalid input and a very large input.
4. Write down the three weakest things and fix them together. Do this twice at most; report what is still weak.
5. Write `docs/NUMBERS.md`: for each number on the pages, the exact phrase used and the matching phrase and unit in the paper or result file. "194 comparisons on 50 trees" is not "194 trees".
6. Check your pages against each line of `docs/REQUESTS.md`.
7. Write `docs/PRESENTER.md`: a 3-minute script in the owner's language, with every quoted number copied from the running app, saying what to click, what to say, likely questions and a fallback. It starts from the way the owner really opens the app, such as Desktop Apps, not from a developer command. Follow it exactly once.
8. Delete your own temporary files from the product folder.

Hand back links to the pages, the screenshots, each use case with its result, what was fixed and what is still weak.
