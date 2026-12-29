# Pull request compliance

[AGENTS.md](../AGENTS.md) defines the repository rules for all contributors and coding agents. Use the [PR template](../.github/pull_request_template.md) for every PR, including documentation changes. Replace the comments with a summary, reason, verification steps and results. Keep all ten checklist labels. Mark each row `[x]` after reviewing it and replace the placeholder with evidence or a specific explanation.

## Examples

- [x] Features — Updated the feature maturity table in docs/FEATURES.md.
- [x] Pip knowledge — Updated directory-branding.json and verified the logo and palette links in both portals.
- [x] Privacy — N/A — Only the layout changed. The same data goes to the same services.
- [x] Tests — Verified the admin and customer links return to the list and preserve edits on Stay.

These are examples of individual rows. A completed PR needs all ten. Do not paste credentials, personal data, private scores or customer evidence into GitHub.

## How the check works

The [GitHub workflow](../.github/workflows/pr-compliance.yml) runs on opening, editing, reopening, updating and marking a PR ready. **Repository compliance** checks the PR body against the files changed since the common ancestor. It then runs the policy tests, Node application tests, UI checks and a Vite build. The workflow uses a read-only token, no deployment secrets and no production database. It reads the checker from the base commit when present so a PR changing the checker also has to satisfy the existing policy. The workflow and proposed code still need review.

| Area | Evidence to provide |
|---|---|
| Features | Update `docs/FEATURES.md` when features or maturity change. |
| User guide | Update `docs/USER_GUIDE.md` for changed behaviour, including the quick reference. |
| Pip knowledge | Update `src/knowledge/pip/*.json` with the user guide for every user-facing change. Identify changed topics and how their links were checked. For work with no user-facing effect give a specific N/A reason. |
| Architecture | Update the relevant architecture, design or operations document. For this check use an architecture or design file under `docs/`, a document under `docs/design/`, the database migration guide or this compliance guide. |
| Privacy | Update `docs/DATA_AND_PRIVACY.md` for changed services, data flows, retention or processing. |
| Deployment | Record functional changes, fixes and configuration in `docs/DEPLOYMENTS.md`. Include the verification state and rollback. Only claim results you observed. |
| Database | Identify each migration, matching rollback and integrity checks. Rehearse against an isolated database and follow the [migration procedure](DATABASE_MIGRATIONS.md). |
| Security | Describe positive and negative permission tests, including access from another customer where applicable. |
| Events | Name the admin events, actor metadata and published-site visitor events affected. Follow the catalogues in AGENTS.md and MAP_ENGAGEMENT.md. |
| Tests | Identify changed tests and outcomes. If existing tests or manual verification cover the change, begin with `Verified` and describe the checks and results. |

**Failures** include incomplete or duplicated rows, unsupported documentation claims, a missing deployment entry or missing test evidence for functional changes. Changes to application code, public assets, scripts, workflows, Supabase and root application configuration count as functional. Documentation and test-only changes still require the checklist. SQL migrations require database and security evidence. A new `YYYYMMDDHHMMSS_name.sql` requires a new `_YYYYMMDDHHMMSS_name.rollback.sql` containing SQL. Authentication and permission paths also require security evidence.

**Pip knowledge enforcement** requires evidence and an added or modified knowledge file for UI paths (pages, components, App.jsx, public assets or index.html), navigation changes, functional work accompanied by guide updates and edits to knowledge files. An empty file, malformed JSON, a deletion alone or only changing tests does not qualify. Keep the remaining catalogue current when retiring features. Topic arrays must have unique IDs, question text, a reply, terms and links. Reviewers must check relevance, actual wiring and user-visible changes outside those path rules, including backend changes.

**Warnings** flag N/A responses for paths likely to affect the feature inventory, guide, architecture, privacy, security or events. Resolve each warning in review. File names cannot establish whether the explanation is true, a rollback is safe or a test exercises the right behaviour. Run relevant SQL, Deno, browser and provider checks separately. Report any checks that could not run.

## Run locally

Commit the changes on the feature branch. Save the completed template outside the repository. Replace the example path with the file you prepared.

```sh
git fetch origin main
node scripts/pr-compliance.mjs origin/main HEAD /tmp/pr-body.md
node --test scripts/pr-compliance.test.mjs 'src/**/*.test.js'
npm run check:ui
npm run build
gh pr create --base main --title "Describe the change" --body-file /tmp/pr-body.md
```

Push the feature branch before creating the PR. After editing the PR body, check the new run with `gh pr checks --watch`. Do not merge a failed check. Follow the approval and completion rules in AGENTS.md.

## Main branch protection — pending

The workflow reports status. GitHub enforcement requires a repository administrator to enable protection separately. It was deliberately left pending when this workflow was added. Until then, GitHub can accept a direct push or a merge with failed checks.

When authorised, review existing protections, then create or extend an active branch ruleset targeting `refs/heads/main`. Require a pull request, require the **Repository compliance** check from GitHub Actions and the existing Vercel project checks, and require an up-to-date branch. Block force pushes and deletion. Preserve any stricter existing rules. Leave bypasses empty unless explicitly approved. Confirm the check names on a real PR before making them required. Verify the effective rules and use a disposable PR with an incomplete checklist to confirm merging is blocked. Correct the checklist, verify the rerun and close the test PR without merging. Never test with a direct push to main.
