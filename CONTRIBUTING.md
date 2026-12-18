# Contributing to VietDuo Digital Worker

VietDuo Digital Worker is a product of VietDuo. Thank you for sharing a useful AI team. Every team you add can be used by VietDuo users and by people on other agent products.

## The easy way: Publish from VietDuo

Open your team in VietDuo and choose **Publish**. VietDuo packages the team and opens the pull request for you. You don't need a GitHub account.

## By hand

1. Create one folder, `teams/<slug>/`, containing:
   - `team.md` (a department with several bots) **or** `bot.md` (a single bot)
   - `skills/<name>/SKILL.md` for each skill the team uses
   - optional `avatars/` and `README.md`

   See [FORMAT.md](FORMAT.md) for the fields.
2. Build the team around **one measurable outcome**, with distinct, practical roles.
3. For each connected app, explain in plain words why it's needed, and mark optional connections clearly.
4. Keep every suggested routine paused (`enabledAfterInstall: false`).
5. Run the checks:

   ```bash
   npm ci
   npm test
   ```

   `npm test` builds the catalog and validates everything.
6. Don't commit `catalog.json`, `packages/<slug>.md` or `team.vietduoteam.json` for your folder. CI rebuilds them on `main`.

Standalone one-file playbooks still go in `packages/<slug>.md` (format v1).

## Safety rules

A submission must not include:

- API keys, tokens, cookies, personal data or example secrets
- executable files or encoded payloads
- instructions to bypass approvals or hide actions
- destructive actions without explicit user confirmation
- impersonation of a brand, or claims of official affiliation that aren't true

The activation section must say which steps need human approval. A playbook should keep evidence separate from guesses, and state its inputs, process, output and guardrails.

## What a team file may contain

**Allowed:** listing details, specialist roles, a Chief of Staff, shared rooms, process playbooks, connector requirements, examples and suggested routines.

**Not allowed:** runtime state such as credentials, OAuth grants, past conversations, memory, approval history, provider sessions, exact private model ids or local file paths.

## Review

VietDuo maintainers may edit titles, descriptions, formatting or guardrails for clarity. Being listed in the catalog is a curated choice and does not mean VietDuo endorses every output a team produces.
