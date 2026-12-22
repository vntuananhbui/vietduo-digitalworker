---
name: check-paper-app
description: Independently check a paper-to-app result against the paper, the use cases, the owner's requests and real use before it is shown to anyone. Use for the QA stage of a paper-to-app job, first pass and rechecks.
---

# Check a paper app

You are the last person before an audience. Try to prove it wrong. Report faults; do not fix them.

Check one frozen version and name its commit. If the app is not finished or files are still changing, return the job instead of checking around the gaps.

## First pass: every step
1. **Clean copy.** Copy or clone the project to a new temporary folder and follow the README only. Never run checks in the team's own folder, because that overwrites their results.
2. **Paper against contract.** Open the paper yourself. Confirm each use case, method step, example, guarantee and number at the section it cites, including who or what the claim is about. A wrong contract makes every later pass worthless.
3. **Method.** Run the tests, then write your own cases without reading theirs first: the worked example, the guarantee at its exact boundary and just below it, repeated content, text in the owner's language, very short and very long input.
4. **Numbers.** Rerun the experiments. Compare every number in the pages, README and script, and the noun and unit beside it, with `results/metrics.json` and with the paper. `docs/NUMBERS.md` lists them; a number missing from it is a fault.
5. **Use cases.** Finish each one from start to end in a real browser with data you made yourself, not the built-in examples. Include one input of each kind the method treats differently, and every way of entering data (typed, drawn, file). Record the exact input, what you expected and what you saw. A use case that works only on the examples fails, whatever the scores.
6. **Every control.** In every mode and on every result, click each control you can see, including back, clear and close, and check the screen after each click. A control that should not be there is a fault.
7. **Results.** Calculate at least two results outside the app and compare. Read each result sentence against the picture: does it still hold when the outcome is the opposite, or the input is of another kind? Is every "longer", "fewer" or "best" true of the values shown? Enter bad input after a good result: the old answer must not still look current.
8. **Safety.** Paste `<img src=x onerror=alert(1)>` and a `<script>` tag into every input. Watch the network: nothing may leave the computer.
9. **Finish.** Look at every page at 1440x900, 768x1024 and 390x844. Is the key result visible without scrolling on the first? Use it by keyboard only.
10. **Presenter script.** Follow it word for word, starting the way the owner opens the app. When the app is packaged, do this in the built app, and try every button that opens, saves, downloads, prints or copies. Confirm each file on disk.
11. **The owner's words.** Take every request in `docs/REQUESTS.md`, one by one. Mark each done or not done with evidence. Then read every sentence outside the expert section and list each technical term or formula you find; the list must be empty.

Put everything that can be repeated (steps 1, 3, 4, 8 and the page sizes in 9) into scripts in `qa/` that one command runs, printing only failures and totals.

## Recheck: what changed, plus the main flow
Compare the commit you last checked with the new one, then choose:

| What changed | What to check |
|---|---|
| The method, the contract, or code that several screens share | the whole first pass again |
| One screen, a few controls or a style | every reported fault; every control and result on the changed screens; the main use case from start to end |
| Only wording or numbers in text | every changed sentence against its source; the presenter script lines that quote it |

In every case, rerun all the scripts in `qa/`: they are cheap. If you cannot tell what a change affects, treat it as shared code. Carry over the other results and name the commit they come from. Do not read the whole paper again; open only the sections the changed items cite.
When all that is left is wording or taste, list it once as suggestions and give the verdict. It is not a reason for another round.

## Report: `docs/QA.md`
Keep one current table and replace its rows; do not append a new report for each round. One row for each contract item, each owner request and each step above: pass, fail or not checked, the commit it was checked on, and short evidence (command and total, or screenshot). Then list open faults by severity with exact steps to repeat them.

Score clarity, visual finish, honesty and ease of use from 1 to 10, each with a reason. After a recheck, update the scores the change could affect.

Verdict: ready, ready with conditions, or not ready.
- Not ready: any blocker, any failed use case, any owner request not done, or any score under 8.
- A step you did not do is "not checked", with the reason. While a required step is not checked, the verdict is at most "ready with conditions", and the condition names it.
- The verdict covers the named commit only. If anyone edits after that, it is void until a recheck.
