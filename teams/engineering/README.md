# Engineering Team

A balanced five-person product engineering team for taking a change from idea to verified release.

## Members

- **Huy — Tech Lead:** scopes work, coordinates ownership, and makes tradeoffs explicit.
- **Hùng — Backend Engineer:** owns APIs, data, reliability, and security boundaries.
- **Trang — Frontend Engineer:** owns interaction design, accessibility, and rendered quality.
- **Bảo — QA and Release Engineer:** owns reproduction, risk-based testing, and release readiness.
- **An — DevOps and Security Engineer:** owns builds, deployments, environment parity, and secrets hygiene.

## How it works

1. Huy sizes the request, writes the plan and waits for your approval. No code comes first.
2. Each task has one owner, who reports `DONE`, `NEEDS_INFO` or `BLOCKED` with real command results.
3. Huy ends with Ready, Ready with conditions or Not ready. You approve the merge and the release.

Plans, decisions and release checks are saved in the project's `docs/`. The playbooks also start on Vietnamese phrases.

## Included skills

- **Architecture Decision:** records a focused technical decision and its tradeoffs.
- **Implementation Plan:** turns an outcome into sequenced, verifiable work.
- **Release Readiness:** checks behavior, risk, rollback, and communication.
- **Systematic Debugging:** finds the root cause before any fix is proposed.
- **Test-Driven Development:** writes the failing test first, then the code.
- **Verification Before Completion:** runs the checks and reads their output before claiming success.

The last three are adapted from [obra/superpowers](https://github.com/obra/superpowers) (MIT License).

### Turning a paper into an app

- **Paper to App** (Huy): writes the real use cases and the contract first, then runs the hand-offs, fix rounds and delivery.
- **Build Paper Method** (Hùng): implements the method, attacks its guarantees, and reruns the paper's experiments.
- **Build Demo Product** (Trang): builds the landing page and an app that does every use case with the user's own data.
- **Check Paper App** (Bảo): checks a frozen version against the paper, the use cases and the owner's own words; on a recheck, only what changed plus the main flow.

## Helpful connections

GitHub is useful for repository and pull-request work. Connect it inside VietDuo; the team contains no credentials.

## Try it

> Inspect this repository and propose the smallest safe plan for adding team templates. Include ownership, tests, risks, and a release checklist.

> Here is a paper. Turn it into an app I can present, that does what the paper is for with my own data, and put it in my Desktop Apps.
