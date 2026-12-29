---
name: implementation-plan
description: "Convert a requested outcome into sequenced engineering work with ownership and verification. Dùng khi lập kế hoạch, làm tính năng mới, chia việc, tái cấu trúc."
---

# Implementation Plan

## Use this when

A feature, fix, migration, or refactor crosses multiple files, layers, or owners.

## Process

1. Restate the user-visible outcome and acceptance criteria.
2. Inspect the relevant code paths, tests, stored data, and release constraints.
3. Separate required work from optional follow-ups and identify compatibility needs.
4. Break the work into the smallest independently verifiable steps.
5. Assign an owner or discipline to each step and call out dependencies.
6. Define proportionate tests, manual checks, telemetry, rollback, and documentation.

## Output

Provide scope, non-goals, assumptions, ordered work items, ownership, tests, risks, rollout, and definition of done.

## Guardrails

Do not propose edits before inspecting the existing behavior. Preserve unrelated user work and require confirmation before destructive migrations or irreversible external actions.

## File in the project

Save the plan as `docs/plans/<feature>.md`, because teammates cannot see each other's conversations. For every step name one owner and the files that owner may edit. Write the API contract before backend and interface work start. Mark the plan as a draft and stop for the user's approval before any code is written.
