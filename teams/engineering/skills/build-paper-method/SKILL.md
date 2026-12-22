---
name: build-paper-method
description: Implement a paper's method from its contract, prove it against the paper's own examples and guarantees, and write measured results to a file. Use for the method stage of a paper-to-app job.
---

# Build the paper's method

## Before coding
Read `docs/USECASES.md`, `docs/CONTRACT.md` and the method, proof and experiment sections of the paper itself. Where they disagree, the paper wins: tell the lead and have the contract corrected. After this, reopen only the section you need.

## Build
1. Write the paper's worked example as a failing test, with the exact printed values. Then implement until it passes.
2. Write a deliberately simple version straight from the definition as well. Compare it with the fast version on many random inputs, including ties, repeats, empty and too-short input.
3. Turn each guarantee into a property test that tries to break it, at the exact boundary and one step on either side.
4. Implement each variant the contract names under its own name. Never mix variants silently.
5. Build what the use cases need around the algorithm, such as comparing a whole batch or ranking the results, not only its core step. Test each use case at the realistic size it names.
6. If the app runs elsewhere (such as the browser), keep one implementation that both the experiments and the app import. If two languages are unavoidable, add a parity test over shared cases.
7. Keep positions in the original input, so the interface can point at the source and not only at the normalized form.

## Measure
- One command reruns every experiment and writes `results/metrics.json`: setting, seed, input size, measured value, paper value with its section, pass mark, verdict, run time.
- Fix the seed, and repeat with at least three seeds when chance matters.
- Time a small run first, and keep the full command within ten minutes.
- Match the paper's setting exactly or label the row `scaled`. Never tune the input to hit the paper's number.
- Name what was counted exactly as the paper does. A number with the wrong noun is a wrong number.
- A failed or unrun item stays in the file with its reason.

## Hand back
The commands and their real totals, with the full output of anything that failed; the files written; any item that failed or was skipped; and every place where the paper was unclear and what you chose.
