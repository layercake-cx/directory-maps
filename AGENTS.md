# Agent instructions — Directory Maps

This file is the authoritative repository policy for Codex, Claude Code, Grok, Cursor and other agents. Read it in full when opening or resuming a session, before migrations, Edge Function deployments, commits, pushes and PRs, and when closing a task. Agent-specific files point here. Keep policy changes here and update the compliance checker and tests if the automated rules change.

## Git workflow (follow this every session, no exceptions)

### 1 — Open: check for existing work, then start on a branch

At the very beginning of every session — including sessions that begin with a "continued from previous conversation" summary — run these three checks and **report the results to the user before doing anything else**:

```bash
# Where are we?
git status

# Any local branches that aren't main?
git branch --sort=-committerdate | grep -v '^\* main$' | head -10

# Any open PRs?
gh pr list --state open
```

**If open branches or PRs exist, tell the user:**
- List each open branch and its most recent commit message.
- List each open PR with its title and URL.
- Ask whether to continue on one of those branches or start a new one.
- Do not create a new branch or write any code until the user has answered.

This prevents stale branches accumulating and ensures work-in-progress isn't silently abandoned.

**Once the user has confirmed the branch to work on** — or if there is nothing open — proceed. If starting fresh on `main`, create a feature branch before writing a single line of code:

```bash
git checkout -b feat/YYYY-MM-DD-short-description
# e.g. feat/2026-06-01-logo-bg-toggle
```

Use the prefix that matches the work:
- `feat/` — new user-facing feature
- `fix/` — bug fix
- `chore/` — tooling, deps, config, docs-only

If the session covers several unrelated things, pick the dominant one for the branch name.

### 2 — Develop: commit little and often when authorised

- Commit after each logical unit of work (one feature, one fix, one migration file).
- Write commit messages that explain *why*, not just *what*.
- A request to follow the branch and PR workflow authorises commits and a branch push. Otherwise commit only when asked. Finish authorised work with all task changes committed. Report any remaining work and leave unrelated changes alone.
- Follow the commit style in the existing log (`git log --oneline -10`).

### 3 — Test: before opening the PR

Run tests for every functional change and record the results. Add regression tests for fixes when practical. For documentation-only work validate the changed links and claims. For application changes, verify the affected feature in the running app as well:
- Check whether a dev server is already listening on port 5173 (`lsof -i :5173`) before starting one — multiple agent sessions share this machine, and a second `npm run dev` will fail on the port, not spin up a second instance. If one is already running, assume it belongs to another session: don't kill it, and note in your summary that you skipped starting your own rather than treating the conflict as an error.
- Start the dev server (`npm run dev`) and smoke-test the changed pages/flows.
- Check the browser console — no new errors or warnings.
- If a database migration was applied, run the post-migration verification block and confirm row counts are unchanged.

### 4 — Close: open a PR, do not merge unilaterally

When the work is done and tested:

```bash
git push -u origin HEAD
gh pr create --title "…" --body-file /tmp/pr-body.md
```

- **Never push directly to `main`** — always go through a PR.
- Complete [.github/pull_request_template.md](.github/pull_request_template.md) before opening the PR. Save it outside the repo, for example as `/tmp/pr-body.md`. Explain what changed, why and how to verify it. Provide evidence or a specific N/A reason for every row. Run the [local compliance checks](docs/PR_COMPLIANCE.md#run-locally).
- Watch the checks on the latest PR revision and investigate failures and warnings. Never merge with a failed or pending check. GitHub branch protection is a separate administrator setting. Follow these rules even when GitHub does not enforce them.
- For changes covered by the deployment log rules below, add the `docs/DEPLOYMENTS.md` entry in the same branch before opening the PR.
- **One piece of work = one branch = one PR, including its deployment records.** Start each separate fix on a fresh branch from current `main` and open its own PR. Record observed staging and Supabase production outcomes there. Report automatic frontend production verification after merge.
- Leave the PR open for the user to review and merge. Do not merge it yourself unless the user explicitly asks.

### If you resumed a session from a summary and skipped the opening checks

Stop immediately. Run the three opening checks now, report the results, and ask the user which branch to work on before continuing. If code has already been written on `main`, follow the recovery steps below.

### If you are mid-session and realise you are on `main`

Stop immediately. Stash or commit your changes, then move them to a branch:

```bash
git stash
git checkout -b feat/YYYY-MM-DD-description
git stash pop
```

---

## Documentation

### Architecture and operational records

Update the relevant architecture or design document in the same PR when changing technical structure, routes, shared components, infrastructure or data contracts. Check `docs/FRONTEND_ARCHITECTURE.md`, `docs/INTEGRATION_ARCHITECTURE.md` and specialist design documents. Update the documentation index when adding a guide. For permissions and data access changes, record role checks, RLS effects and tenant isolation tests. Review admin and visitor instrumentation using the catalogues below.

### Third-party integrations and privacy

Whenever you **add, change, or remove a third-party integration** (any external API, service, or SDK — including new environment variables or changed data flows), update **`docs/DATA_AND_PRIVACY.md`** in the same task. This document is the canonical record used to keep the privacy policy and client DPAs accurate.

Specifically update it when:
- A new external service is connected (new API, SDK, or webhook)
- An existing integration changes what personal data it receives or where it processes it
- An integration is removed
- A provider's DPA terms or processing region change
- A new environment variable points to an external service

When you **build, change, or remove** a user-facing feature:

1. Update **`docs/USER_GUIDE.md`** in the same change (steps, routes, quick reference).
2. Update **Ask Pip’s product knowledge** in `src/knowledge/pip/` alongside the user guide for every user-facing addition, change or removal, including behaviour implemented outside the UI. Keep answers, common question phrasings, permissions and links to real destinations current. Remove obsolete advice, connect new topics to the assistant and test the answers and links in each affected portal. Include the topic and verification in the PR’s **Pip knowledge** row. Reserve N/A for work without a user-facing effect.
3. Update **`docs/FEATURES.md`** when the feature inventory or maturity changes.
4. Link specialist docs (`docs/GOOGLE_SHEETS_SYNC.md`, etc.) from USER_GUIDE when appropriate.
5. Add or update an entry in **`docs/DEPLOYMENTS.md`** (see below).

Use real labels, current browser routes and client-facing steps. Keep implementation details in the inventory and architecture documents.

**Doc index:** `docs/README.md` · **Integrations & secrets:** `docs/INTEGRATION_ARCHITECTURE.md` · **Repo overview:** `README.md`

## Deployment log (write an entry for every meaningful change)

Every time you implement a meaningful change — feature, fix, migration, configuration — add an entry to **`docs/DEPLOYMENTS.md`** before the work is considered done. This is the plain-English record of what this codebase has become and why.

**When to write an entry:**
- Any new feature or behaviour change visible to users.
- Any bug fix that was causing real problems.
- Any database migration (forward or rollback).
- Any change to environment config, Edge Functions, or deployment settings.
- You do not need a separate entry for pure documentation edits or tiny typo fixes.

**What to write:**
- Plain English. Write for a smart person who wasn't in the room, not for a compiler.
- "What changed" explains *what it does now* and *why it was needed*, not just what files you edited.
- "Rollback plan" must be concrete: which migration file to run, which commit to revert to.
- Mark the verification checklist honestly — leave boxes unchecked if staging hasn't been tested yet; don't tick them speculatively.

**Format:** newest entry at the top, use the template in `docs/DEPLOYMENTS.md`. Each entry is headed `## YYYY-MM-DD — [Staging | Production]`.

### Supabase migrations and Edge Functions before merge

The steps below apply to Supabase migrations and Edge Functions. For frontend changes, follow [Frontend deployment](#frontend-deployment). If a PR changes both, complete the approved Supabase steps before merging so the backend is ready when the frontend goes live.

**Staging is pre-authorised.** Use the automatic Vercel preview for frontend staging. Deploy ready Edge Function and database changes to staging without asking for separate approval. Follow the target verification, testing, migration and rollback procedures below. Respect any task-specific instruction to keep work local or read-only.

1. Deploy to staging from the feature branch; write the `DEPLOYMENTS.md` entry (staging outcome, unchecked verification boxes) and commit it in the same branch.
2. The user verifies staging and explicitly signs off on production (the production rules above are unchanged).
3. **Before deploying to production from the branch, make sure the branch contains current `origin/main`** (merge or rebase). Deploying from a stale branch can silently roll back someone else's merged change to the same function. Check `git log origin/main..HEAD` and `git diff origin/main...HEAD` look like only your work.
4. Deploy to production, then update the entry in the same branch (production version, time, outcome; tick only what was actually verified), and push.
5. Only then does the user merge the PR. One branch, one PR, one merge, with the log already true.

If the user merges *before* the production deploy, don't open a docs-only branch to record it. Tell the user the entry is stale, and fold the correction into the next PR's `DEPLOYMENTS.md` edit unless they ask for it sooner. For a deploy that has no feature branch of its own (e.g. redeploying an already-merged function), record it in the next PR the same way, or open a single `chore/` branch only if the user asks.

## Stack

Vite + React (BrowserRouter) · Supabase · Google Maps · Resend · Stripe (partial)

## Frontend deployment

**Vercel deploys the frontend automatically through GitHub.** The `directory-maps` project serves [maps.layercake-cx.biz](https://maps.layercake-cx.biz). GitHub Pages was retired on 17 November 2026.

1. Push the feature branch and open a PR. Check the Vercel preview for that commit and verify the affected flow against staging. For changes that require a deployment record, include the preview outcome and rollback target in the PR. Leave production verification pending until the merge.
2. Follow the [PR and merge rules](#4--close-open-a-pr-do-not-merge-unilaterally). Merging into `main` triggers the production build, including for documentation-only merges. Do not run a separate frontend deploy or promote a branch build.
3. After merging, check the Vercel status for the merge commit. Verify that the `directory-maps` deployment is Ready and current on the live domain. Smoke-test the affected routes and report the result. If the build fails, investigate and follow the separate fix branch workflow.

The app uses the SPA rewrite in `vercel.json` and Vercel Edge Middleware in `middleware.js`. The Git integration releases the frontend and middleware only. Supabase production changes still require explicit approval.

## Supabase CLI — use the installed binary, never `npx supabase`

**Always run `supabase ...` directly** (it's already installed via Homebrew at `/opt/homebrew/bin/supabase`, already logged in, and typically already linked to staging from the main repo checkout). Confirm with `command -v supabase` if unsure.

**Never run `npx supabase ...`.** `npx` ignores the installed binary and downloads a separate, freshly-fetched copy with no stored login session. That fresh copy will try to start an interactive login flow the moment you run any command that needs auth (e.g. `projects list`, `db push`) — which can hang for its full timeout and, on macOS, trigger a Keychain permission prompt for the *user* to handle, not something an agent should be initiating. If a `supabase` command using `npx` hangs or looks like it's waiting on input, stop it immediately (don't wait it out) — it's not a slow network call, it's an auth flow that needs a human.

**Before running `db push` (or any command that reads `supabase/migrations/`) in a shared working directory:** check `git status` for uncommitted/untracked migration files first. If another session's WIP migration is sitting there uncommitted, `db push` will happily try to apply it too — it has no concept of "whose" file it is. Prefer running from an isolated `git worktree` containing only your own branch's files when the shared directory might have someone else's in-progress migration in it.

## Edge Function deployments

**Never deploy an Edge Function to production without explicit user confirmation.**

Treat Edge Function deployments exactly like database migrations — staging first, production only after the user has verified staging and explicitly asked you to deploy to production.

**Rules:**
- Deploy to the **test project** (`beqejxneehilplrtpntn`) first.
- Tell the user what was deployed and ask them to verify it works.
- Only deploy to the **production project** (`gxixwdjfmegxcxfeflro`) when the user explicitly says to.
- When deploying, always specify `--project-ref` to be explicit about the target. Never rely on whichever project happens to be linked.

```bash
# Staging only (default — always safe to do)
supabase functions deploy <function_name> --project-ref beqejxneehilplrtpntn

# Production — only after explicit user sign-off
supabase functions deploy <function_name> --project-ref gxixwdjfmegxcxfeflro
```

**`generate_directory_site` specifically:** if your change touches `builders.ts`'s markup or CSS (`BASE_STYLE`/`EXTRA_STYLE`/`LAYOUT_STYLE`/`buildEntryPage`/`buildDirectoryLandingPage`/etc.) — even a small bug fix, not just a redesign — **bump `ENTRY_TEMPLATE_VERSION`** (top of `builders.ts`) in the same deploy. This repo's incremental "auto" publish path only rebuilds an entry when its *data* changed; it has no way to know this file's own code changed. Forgetting the bump means a directory's next ordinary Publish does an incremental rebuild and your change silently never reaches any already-published page — this happened for real on 2026-09-29 (a panel_background_color fix shipped without the bump, published, and visibly didn't take effect). If you deploy this function and don't remember bumping this constant, go back and check before telling the user it's live.

---

## Database migrations (required reading before touching the schema)

Full procedure: **`docs/DATABASE_MIGRATIONS.md`**

**Absolute rules — no exceptions:**

1. **Never run a migration on production without first running it on staging** (Supabase test project / Vercel Preview).
2. **Every migration needs a rollback file** (`YYYYMMDDHHMMSS_name.rollback.sql`) written at the same time.
3. **Dry-run before every apply**: wrap the migration body in `BEGIN; … ROLLBACK;` in the SQL editor and confirm no errors before committing any changes.
4. **Run the integrity checklist** (row counts, RLS status, orphan checks) before and after every migration. If any count changes unexpectedly, stop immediately.
5. **Forbidden without explicit sign-off**: `DROP TABLE`, `TRUNCATE`, `DROP COLUMN` (forward migrations), bulk `DELETE`, `RENAME TO`. Always back up data before any destructive step.

**When writing a migration as an agent:**
- Output the migration file and rollback file.
- Include the dry-run block and integrity checklist as comments in the file.
- Flag any forbidden operations explicitly and require user confirmation.
- **Staging** (pre-authorised): confirm the CLI is linked to the staging project ref (never an ambiguous or unconfirmed link), run the dry run for real, and if it passes cleanly, apply to staging and run the integrity checklist. See `docs/DATABASE_MIGRATIONS.md` for the full procedure.
- **Production always requires a separate, explicit human go-ahead** — never apply to production as a default next step after staging succeeds, even if asked to run staging.

Migration files live in `supabase/migrations/` and are named `YYYYMMDDHHMMSS_short_description.sql`.

## Conventions

- Minimize scope; match existing patterns in `src/`.
- Follow the commit authorisation rules in §2 of the Git workflow.
- Auth is **email + password** for signup/login; team invites use invitation links to signup/login, not magic-link OTP.
- **UI:** build in-app (`/client`, `/admin`) screens with the kit in `src/components/ui/` and the layouts, not hand-rolled styles; check `/admin/ui-kit` first, and run `scripts/check-ui.sh` before opening a PR. See `docs/FRONTEND_ARCHITECTURE.md` §5.

## Directory entries CSV import/export contract

The Entries tab's CSV import, export, and "Download CSV template" (`src/components/directories/DirectoryEntriesPanel.jsx`) share one column contract — `buildEntryCsvHeader()` builds the header all three use, so they cannot silently drift apart. **Whenever you add a column to `directory_entries`**, explicitly decide whether it belongs in this contract:

- If it's a real, user-editable field (like the SEO/social/panel-style/visibility-toggle columns added 2026-09-17): add it to `EXTRA_FIELD_KEYS` (and `BOOL_DEFAULT_TRUE_FIELDS` / an allowed-values list if it needs one) in `DirectoryEntriesPanel.jsx`, wire its parsing/validation into `doImport()`'s row mapping, and add it to `docs/DIRECTORIES.md`'s column list.
- If it's system-managed or computed (timestamps, `geocode_status`/`geocoded_at`, `source`, AI-generated fields like `ai_summary`) — **don't** add it. A bulk CSV round-trip shouldn't be able to blank out data another feature owns.
- `slug` is a special case: it's `NOT NULL` and unique per directory, and only auto-fills from `name` on `INSERT` (not `UPDATE`). The import treats a blank `slug` cell as "leave it alone" on an existing entry and "let the DB trigger derive it" on a new one — see the comment in `doImport()` before copying this pattern for any other similarly-constrained column.

## Client vs admin parity

Most user-facing pages exist in both a client portal version (`src/pages/client/`) and an admin version (`src/pages/admin/`). When asked to make a change to a map design view (or any other shared UI surface), **assume the request applies to both client and admin versions** and confirm this with the user before implementing. If the change is clearly admin-only or client-only from context, note that assumption explicitly.

## Admin event instrumentation (required for admin features)

Whenever you **create or change an admin-only workflow** (admin pages, admin RPCs, Edge Functions used by admin, back-office tools), you must ensure the workflow includes **structured admin events** that mirror the existing *user engagement* event style:

- **`event_type`**: stable `snake_case` string
- **`meta`**: structured JSON object (event-specific fields; no freeform blobs)

This is analogous to the public engagement framework documented in `docs/MAP_ENGAGEMENT.md` (`map_engagement_events.event_type` + `meta`). Admin events should follow the same principles: **consistent names**, **minimal but useful metadata**, and **future-proof** fields.

### 1) Naming and structure

- **Event naming**: `<category>_<action>` (all `snake_case`)
- **Categories** (high-level domains):
  - **Map design**: `map_design_*`
  - **Publication**: `map_publish_*`
  - **Data (import/sync/geocode)**: `data_*`
  - **Team and users**: `team_*`
  - **Email**: `email_*`
  - **Billing**: `billing_*`
  - **Deploy / operations**: `ops_*`
  - **Leads (pre-account enquiries)**: `leads_*`
  - **Entitlements (commercial/tier gating)**: `entitlements_*`
  - **Domains (custom domain / subdomain publishing)**: `domain_*`
  - **Directory AI content generation**: `directory_ai_content_*`
  - **Directory AI search**: `directory_ai_search_*`
  - **Directory entries (CSV & lifecycle)**: `directory_entry_*`
  - **Directory content pages**: `directory_content_page_*`
  - **Directory page blocks**: `directory_page_block_*`, `directory_page_blocks_*`, `directory_block_template_*`
  - **Integrations (platform-level connections, e.g. AI providers)**: `integration_*`
  - **AI model configuration**: `ai_*`
  - **Assistant (Ask Pip preview)**: `admin_assistant_*`

### 2) Required metadata (for all admin events)

Every admin event must include these `meta` keys when applicable:

- **`actor_user_id`**: authenticated user id performing the action (typically `auth.uid()`)
- **`actor_contact_id`**: the actor’s `contacts.id` when the action is performed in the context of an organisation (helps separate *who* did it from `auth.users` identity)
- **`actor_role`**: `admin` (or `owner`/`manager` when a “client admin” action happens in client portal but should still be treated as an admin-style event)
- **`actor_admin_scope`**: `platform_superadmin` | `platform_admin` | `client_owner` | `client_manager` | `client_member` (use `platform_*` when the actor is a Layercake Maps superadmin/admin and does not belong to the target org)
- **`client_id`**: target organisation id (this is the **organisation** / tenant)
- **`map_id`**: when the action is map-scoped
- **`source`**: UI surface / entry point, e.g. `admin_dashboard`, `admin_map`, `client_portal`, `edge_function`, `cron`
- **`request_id`**: stable id for correlating multi-step operations (if available)
- **`error`**: only on failure events (string message, no stack traces)

**Actor vs target:** for platform superadmins, `client_id` may be **null** as an actor attribute. In events, treat `client_id` as the **target organisation** (if any). If a platform admin performs an action on behalf of an org, include:

- `actor_admin_scope: "platform_superadmin"` (or `"platform_admin"`)
- `client_id`: the **target** org id (when the action is org-scoped)
- `actor_contact_id`: typically `null` (unless the platform admin is also explicitly a contact in that org)

**Privacy / security (non-negotiable):** never store secrets or sensitive payloads in `meta`:

- No OAuth tokens / refresh tokens
- No API keys
- No raw email bodies
- No full raw CSV contents
- Prefer hashes (e.g. `invitee_email_hash`) over raw emails where possible

### 3) Event catalogue (known functionality)

Use these event types and metadata fields as the baseline. When implementing, prefer these exact names over inventing new ones.

#### Map design

- **`map_design_created`**
  - `meta`: `client_id`, `map_id`, `name`, `slug`, `default_center` (`{lat,lng}`), `default_zoom`, `enable_clustering`, `show_list_panel`
- **`map_design_updated`**
  - `meta`: `client_id`, `map_id`, `changed_fields` (string[]), `draft_save` (boolean), optional `previous`/`next` (small objects only when safe)
- **`map_design_theme_updated`**
  - `meta`: `client_id`, `map_id`, `changed_fields` (string[]), `pin_style`, `pin_size`, `map_type_id`
- **`map_design_group_created` / `map_design_group_updated` / `map_design_group_reordered` / `map_design_group_deleted`**
  - `meta`: `client_id`, `map_id`, `group_id`, optional `group_name`, `sort_order` / `order` (array of ids)
- **`map_design_color_field_changed`** (Categories V2)
  - `meta`: `client_id`, `map_id`, `field_id` (the `map_filter_fields` row now driving pin colour, or `null` for "Group (default)")
  - Fired from the Filters panel's "Colour pins by" selector (`FilterFieldsPanel.jsx`). Takes effect on next Publish, same as other filter field display config.

#### Publication

- **`map_publish_requested`**
  - `meta`: `client_id`, `map_id`, `note_present` (boolean), `has_unpublished_changes` (boolean)
- **`map_published`**
  - `meta`: `client_id`, `map_id`, `publication_id`, `note_present` (boolean)
- **`map_publish_failed`**
  - `meta`: `client_id`, `map_id`, `error`
- **`map_publish_rolled_back`**
  - `meta`: `client_id`, `map_id`, `from_publication_id`, `to_publication_id`

#### Benchmark resource library

- `data_benchmark_resource_upload_*`, `data_benchmark_resource_archive_*` and `data_benchmark_resource_restore_*` record requested, completed and failed actions. Include kind, resource ID when available, new version ID and number on upload success and an error code on failure.
- `data_benchmark_resource_viewed` and `data_benchmark_resource_downloaded` record kind, version ID and number. Never log file content, filename, name or description.

#### Benchmark configuration

- `data_benchmark_settings_completed`, `data_benchmark_archive_completed`, `data_benchmark_restore_completed` record the benchmark ID and record ID with the standard actor and customer fields.
- `data_benchmark_duplicate_requested`, `data_benchmark_duplicate_completed`, `data_benchmark_duplicate_failed` and corresponding `data_benchmark_duplicate_edition_*` events record the benchmark ID, copy scope when applicable, resulting edition ID on success and error code on failure. Keep free text, evidence and organisation details out of metadata.

#### Data (CSV import / Google Drive / sync / geocode)

- **`data_csv_uploaded`**
  - `meta`: `client_id`, `map_id`, `row_count`, `has_lat_lng` (boolean), `geocode_missing_enabled` (boolean)
- **`data_import_completed`**
  - `meta`: `client_id`, `map_id`, `rows_imported`, `rows_skipped`, `mode` (e.g. `upsert`)
- **`data_import_failed`**
  - `meta`: `client_id`, `map_id`, `error`
- **`data_google_drive_connected`**
  - `meta`: `client_id`, `map_id`, `provider` (`google_sheets`)
- **`data_google_drive_file_selected`**
  - `meta`: `client_id`, `map_id`, `spreadsheet_id`, `sheet_id` (nullable), `sheet_name` (nullable), `mime_type`, `file_name`
- **`data_google_drive_validation_failed`**
  - `meta`: `client_id`, `map_id`, `issues` (string[])
- **`data_sync_requested`**
  - `meta`: `client_id`, `map_id`, `provider`, `schedule` (`manual` / `nightly`), `source` (`client_portal` / `cron`)
- **`data_sync_completed`**
  - `meta`: `client_id`, `map_id`, `provider`, `rows_synced`, `warnings` (string[])
- **`data_sync_failed`**
  - `meta`: `client_id`, `map_id`, `provider`, `error`
- **`data_geocode_started` / `data_geocode_completed` / `data_geocode_failed`**
  - `meta`: `client_id`, `map_id`, `rows_queued` / `rows_geocoded`, `error` (on fail)
- **`data_directory_linked` / `data_directory_unlinked`** (DIR-E4-S2 — map reads pins live from a directory)
  - `meta`: `client_id`, `map_id`, `directory_id`, `source` (`admin_map` / `client_portal`)

- **`data_benchmark_create_completed` / `data_benchmark_organisation_completed` / `data_benchmark_edition_completed`**
  - Include actor, client, source, benchmark ID and saved record ID. Keep organisation details out of event metadata.
- **`data_benchmark_copy_requested` / `data_benchmark_copy_completed` / `data_benchmark_copy_failed`**
  - Include actor, client, source and benchmark ID. Record selection count on request, copied/skipped counts on completion or error code on failure.

- **`data_benchmark_author_changed` / `data_benchmark_draft_saved` / `data_benchmark_version_published` / `data_benchmark_edition_validated`**
  - Actor, customer and source plus target user and grant status, definition kind/ID/version, or edition, method, benchmark IDs and subject count. Exclude names, prompts and findings.

- **`data_benchmark_execution_rate` / `_start` / `_increase` / `_pause` / `_resume` / `_cancel` / `_reconcile`**
  - Record actor, client, source and edition, plus run ID and amount in pence when applicable. Keep provider receipts, credentials, research and dispatch tickets out of event metadata.

- **`data_benchmark_review_assign` / `_decide` / `_draft` / `_approve`**
  - Record the client, source and run ID. Keep access purpose, targets and actors in the restricted review audit trail. Exclude evidence, rationale and scores from analytics.

- **`data_benchmark_delivery_compose` / `_approve` / `_grant` / `_revoke` / `_archive` / `_later`**
  - Record workspace, source and run ID. Keep representative details, recommendations and participant access in the protected database only.

#### Team and users

- **`team_invite_created`**
  - `meta`: `client_id`, `invitation_id`, `invitee_email_hash` (never raw email), `role` (`manager` / `member`)
- **`team_invite_email_sent`**
  - `meta`: `client_id`, `invitation_id`, `email_provider` (`resend`)
- **`team_invite_cancelled`**
  - `meta`: `client_id`, `invitation_id`
- **`team_member_role_changed`**
  - `meta`: `client_id`, `contact_id`, `from_role`, `to_role`
- **`team_member_removed`**
  - `meta`: `client_id`, `contact_id`
- **`team_map_permission_changed`**
  - `meta`: `client_id`, `map_id`, `contact_id`, `action` (`grant` / `revoke`)

#### Email

- **`email_contact_message_sent`**
  - `meta`: `client_id`, `map_id`, `listing_id`, `email_provider` (`resend`)
- **`email_contact_message_failed`**
  - `meta`: `client_id`, `map_id`, `listing_id`, `error`
- **`email_domain_setup_started` / `email_domain_verified` / `email_domain_verify_failed`**
  - `meta`: `client_id`, `profile_id` (messaging profile), `email_provider` (`resend`), `domain`, `error` (on fail), `source`
- **`email_profile_created` / `email_profile_updated` / `email_profile_deleted`**
  - `meta`: `client_id`, `profile_id`, `email_provider` (`resend`), `source`; `changed_fields` (string[], updated); `maps_affected`, `directories_affected` (counts, deleted)
  - Messaging profiles are organisation-level sending identities (`messaging_profiles`). Never put the From address in `meta`.
- **`email_directory_template_updated` / `email_directory_template_reset` / `email_directory_template_test_sent`**
  - `meta`: `client_id`, `directory_id`, `template_key` (`claim_sign_in` / `claim_invite` / `claim_request_notification`), `source`; `changed_fields` (string[], updated only)
  - Fired from `DirectoryEmailTemplatesEditor.jsx` (Email settings → System emails). Never store subject, heading or body text, or the test recipient.
- **`email_map_settings_updated` / `email_directory_settings_updated`**
  - `meta`: `client_id`, `map_id` or `directory_id`, `profile_id`, `enabled`, `test_mode`, `changed_fields` (string[]), `source`
  - Fired from `EntityMessagingSettings.jsx` (map Messaging tab, directory Settings → Email sending page). Never store the test recipient or message text.

#### Billing

- **`billing_checkout_session_created`**
  - `meta`: `client_id`, `stripe_mode` (`test`/`live`), `price_id`, `plan`
- **`billing_checkout_failed`**
  - `meta`: `client_id`, `error`

#### Deploy / operations

- **`ops_deploy_hook_triggered`**
  - `meta`: `environment` (`preview`/`production`), `source` (`admin_ui`)
- **`ops_deploy_hook_failed`**
  - `meta`: `environment`, `error`
- **`ops_entitlement_kill_switch_toggled`**
  - `meta`: `feature_key`, `enabled`, `actor_admin_scope: "platform_superadmin"`, `source`
  - Platform-wide (no `client_id`) — the kill switch is a global emergency force-off for one feature, not scoped to a client.

#### Entitlements

- **`entitlements_plan_beta_updated`** records plan_key, flag, previous and enabled (null for inherit), inherited, affected_count and platform actor. Exclude customer names.
- **`entitlements_plan_default_updated`** records plan_key, feature_key, entitlement_type, previous and new typed value, affected_count and platform actor. No customer names.
- **`entitlements_plan_changed`**
  - `meta`: `client_id`, `from_plan_key`, `to_plan_key`
- **`entitlements_override_set`**
  - `meta`: `client_id`, `feature_key`, `entitlement_type`, plus whichever value field(s) changed (`bool_value` / `limit_value` / `included_allowance` / `expires_at`), `reason` (optional)
- **`entitlements_override_cleared`**
  - `meta`: `client_id`, `feature_key`
- **`entitlements_limit_blocked`**
  - `meta`: `client_id`, `feature_key`, `source` (UI surface where the blocked attempt happened, e.g. `admin_client_detail`)
  - Fired when a UI action is pre-emptively blocked by a plan/volume limit (e.g. admin "New map" at `max_maps`) before the user reaches the gated screen.

#### Leads (pre-account enquiries)

- **`leads_status_changed`**
  - `meta`: `lead_id` (`beta_signups.id`), `from_status`, `to_status`, `source` (`admin_leads`)
  - No `client_id` — leads are pre-account and not yet tied to an organisation.

#### Domains (custom domain / subdomain publishing — Bring Your Own Domain epic)

A domain publishes exactly one entity — a map or a directory (`client_domains.map_id` XOR `directory_id`). Events carry both `map_id`/`directory_id` fields; whichever doesn't apply is `null`.

- **`domain_added`**
  - `meta`: `client_id`, `map_id`, `directory_id`, `hostname`, `source` (`client_portal` / `admin_dashboard`)
- **`domain_verified`**
  - `meta`: `client_id`, `map_id`, `directory_id`, `hostname`, `source`, `login_redirect_registered` (boolean, directory domains only — whether `https://<hostname>/login` was added to the Auth redirect allow list)
- **`domain_verify_failed`**
  - `meta`: `client_id`, `map_id`, `directory_id`, `hostname`, `source`
  - Fired when a verify attempt completes but DNS isn't fully correct yet — not a hard error, just "not active yet."
- **`domain_removed`**
  - `meta`: `client_id`, `map_id`, `directory_id`, `hostname`, `source`

#### Directory settings

- **`directory_settings_updated`**
  - `meta`: `client_id`, `directory_id`, `changed_fields` (string[])
  - Fired from the Directory Settings tab's "General settings" (title), "SEO settings", **Search** (`location_search_enabled`), and **Analytics & Tracking** (`analytics_json` GA4/GTM destinations) panels.
- **`directory_branding_updated`**
  - `meta`: `client_id`, `directory_id`, `has_logo` (boolean), `has_favicon` (boolean), `has_hero_banner` (boolean), `changed_fields` (string[], top-level `theme_json` keys that differ from the last save — added 2026-11-15), `listing_layout` (`list` / `cards`)
  - Fired from Look & feel (`LookAndFeelPage.jsx`, formerly the Branding tab) on every save — colours (including the header/body/footer region overrides added in the Directory Theming plan), fonts, logo URL, favicon URL, hero banner and the card listing layout keys (`listingLayout`, `cardColourBy`, `cardShowSummary`, `cardCtaLabel`) all persist together as one `theme_json` write; `changed_fields` names which keys moved.
- **`directory_theme_preset_saved`**
  - `meta`: `client_id`, `preset_id`
  - Fired from the Branding tab's Presets section when the current draft theme is saved as a new org-scoped `directory_theme_presets` row.
- **`directory_theme_preset_applied`**
  - `meta`: `client_id`, `preset_id`, `directory_id`
  - Fired when a saved org preset (or one of the 5 built-in presets — those don't reach this event, only `directory_theme_preset_saved`/`_deleted` involve a real row) is applied. "Applied" merges the preset's values into the unsaved draft only — the admin still has to click **Save branding** to persist, same as the built-in preset dropdown; this event fires at merge time, not at the subsequent save (which fires its own `directory_branding_updated`).
- **`directory_theme_preset_deleted`**
  - `meta`: `client_id`, `preset_id`
  - Fired when an org-saved preset is deleted. Never fires for the 5 built-in presets (not deletable).
- **`directory_enquiry_settings_updated`** — **retired (2026-10-04).** The directory-wide contact inbox was removed; the Contact button sends to each entry's own email. Settings changes now fire `email_directory_settings_updated`. Nothing emits this event any more.
  - The visitor events for the public button (`listing_enquiry_open`, `listing_enquiry_sent`) are engagement rows, not admin events — see `docs/MAP_ENGAGEMENT.md` and section 5 below.
- **`directory_created`**
  - `meta`: `client_id`, `directory_id`, `name`, `slug`, `source_map_id` (present only for "Build a directory from this map"; `null` otherwise), `categorisations_migrated` (count of the source map's filter fields carried across as categorisations attached to the new directory, `null` if not applicable or the count couldn't be determined — see `create_directory_from_map()`)
  - Fired from both `ClientMapData.jsx`/`AdminMapData.jsx`'s "Build a directory from this map" action.

#### Directory entries

Emitted by `DirectoryEntriesPanel.jsx` (shared by admin and client portal). These predate this
catalogue's `data_*` convention for CSV import — kept as `directory_entry_*` for consistency within
that one file rather than split across two prefixes; retrofitted here as documentation, not renamed.

- **`directory_entry_imported`**
  - `meta`: `directory_id`, `rows_imported`, `rows_skipped`, `mode` (`overwrite` / `append`), `warnings` (string[], unknown categorisation-term tokens)
- **`directory_entry_csv_exported`**
  - `meta`: `directory_id`, `rows_exported`
  - Fired by the Entries tab's "Export CSV" action (DIR-E1-S8) — exports every entry (including inactive) in the same column order the import expects, so the file can be re-imported to update entries in place.
- **`directory_entry_deleted`**
  - `meta`: `directory_id`, `entry_id`, `name`
- **`directory_entry_bulk_archived`**
  - `meta`: `directory_id`, `entry_count`, `is_active` (the target state applied to the selection)
- **`directory_entry_team_member_added`** / **`directory_entry_team_member_removed`**
  - `meta`: `directory_id`, `entry_id`, `team_member_id`
  - Fired from `TeamMembersEditor.jsx` (Claimed Directory Listings epic §10/§11, admin/client-portal side — the claim-user side fires `claimed_listing_updated` instead, per the `claim_*` category below).

#### Directory content pages

Feature 6 of the Directory Searchability & AI Metadata plan — editor-built pages (About, How to join, a sector guide) alongside a directory's entries. Emitted by `DirectoryContentPagesPanel.jsx`.

- **`directory_content_page_created`**
  - `meta`: `directory_id`, `page_id`, `title`
- **`directory_content_page_updated`**
  - `meta`: `directory_id`, `page_id`
- **`directory_content_page_deleted`**
  - `meta`: `directory_id`, `page_id`, `title`
- **`directory_content_pages_reordered`**
  - `meta`: `directory_id`, `page_ids` (string[], the tree in display order after drag-and-drop)
  - Fired when the Pages tab's drag-and-drop persist succeeds (parent relationships and sibling `position` together). Form saves still use `directory_content_page_updated`.
- **`directory_content_page_ai_draft_requested`** / **`_ai_draft_generated`** / **`_ai_draft_failed`**
  - `meta`: `directory_id`, `page_id`, `error` (on fail)
  - The editor supplies an outline; Claude drafts the page body. Never persisted by the Edge Function itself — lands in the (unsaved) rich text editor for review, same pattern as `directory_ai_content_*`.
- **`directory_content_page_ai_seo_requested`** / **`_ai_seo_generated`** / **`_ai_seo_failed`**
  - `meta`: `directory_id`, `page_id`, `error` (on fail)
  - Separate "Generate SEO with AI" action: drafts the meta title and description only. Lands in the unsaved form, never persisted by the Edge Function.

#### Directory page blocks

Block pages (docs/FEATURES.md §4.4l). Emitted by `PageBlocksEditor.jsx` (entry Content tab, content Pages screen, Listing Manager) and `BlockLibraryPage.jsx`. Never put block content in `meta`.

- **`directory_page_blocks_converted`**
  - `meta`: `directory_id`, `page_kind` (`entry` / `content_page`), `page_id`, `blocks_created`, `source` (`page_editor` / `claim_manager`)
- **`directory_page_block_added`**
  - `meta`: `directory_id`, `page_kind`, `page_id`, `block_id`, `block_type`, `region`, optional `template_id`, `source`
- **`directory_page_block_updated`**
  - `meta`: `directory_id`, `page_kind`, `page_id`, `block_id`, `block_type`, `detached_from_template` (boolean)
- **`directory_page_block_moved`**
  - `meta`: `directory_id`, `page_kind`, `page_id`, `block_id`, `block_type`, `region`, optional `to_index`, `from_region`
- **`directory_page_block_removed`** / **`directory_page_block_reset`**
  - `meta`: `directory_id`, `page_kind`, `page_id`, `block_id`, `block_type`, optional `template_id`
- **`directory_page_draft_saved`** / **`directory_page_published`**
  - `meta`: `directory_id`, `page_kind`, `page_id`, `block_count`, optional `claim_id`
  - Fired by the focused editor (`FocusedBlockEditor.jsx`): Save draft applies the working copy; Publish rebuilds only that one page (the Edge Function also logs the user id).
- **`directory_block_template_saved`**
  - `meta`: `directory_id`, `template_id`, `block_type`, `source`; from the library also `page_kind`, `new`, `lock_position`, `lock_content`, `auto_add`; from "Save as library template" `from_page: true`
- **`directory_block_template_stamped`**
  - `meta`: `directory_id`, `template_id`, `block_type`, `pages_stamped`
- **`directory_block_template_deleted`**
  - `meta`: `directory_id`, `template_id`, `block_type`, `pages_detached`

#### Directory AI content generation

Successor to the removed map-level "AI search enrichment" feature (`ai_search_*` events never existed under this catalogue — that feature predates this instrumentation convention).

- **`directory_ai_content_prompt_updated`**
  - `meta`: `client_id`, `directory_id`, `prompt_set` (boolean)
- **`directory_ai_content_requested`**
  - `meta`: `client_id`, `directory_id`, `entry_id`, `source` (`admin_dashboard` / `client_portal`)
- **`directory_ai_content_generated`**
  - `meta`: `client_id`, `directory_id`, `entry_id`
- **`directory_ai_content_failed`**
  - `meta`: `client_id`, `directory_id`, `entry_id`, `error`
- **`directory_ai_content_bulk_requested`**
  - `meta`: `client_id`, `directory_id`, `entries_queued`; `target` (`seo_metadata` for the SEO backfill); `retry` (`true` when it is a "Retry failed" re-queue rather than a new run)
- **`directory_ai_content_bulk_completed`**
  - `meta`: `client_id`, `directory_id`, `entries_processed`, `entries_failed`
- **`directory_entry_content_restored`**
  - `meta`: `client_id`, `directory_id`, `entry_id`, `version_id`
  - Fired when an admin/client loads an old version from an entry's history back into the (unsaved) editor.

#### Directory AI search

Successor to the removed map-level "Ask AI" search (`search_listings_by_intent`), which predates this instrumentation convention. Only config-time (admin/client-portal) actions are logged here — a visitor's Help me choose conversation, run through the public `directory_ai_search` Edge Function, is anonymous public traffic, not an authenticated actor performing an admin-style action, so it deliberately isn't logged through this admin-event system (rely on Edge Function invocation/error logs instead).

- **`directory_ai_search_prompt_updated`**
  - `meta`: `client_id`, `directory_id`, `prompt_set` (boolean)
- **`directory_ai_search_web_toggled`**
  - `meta`: `client_id`, `directory_id`, `enabled` (boolean)
  - Fired only when the web-search opt-in's value actually changes on save, not on every unrelated prompt save.

#### Integrations

Platform Integrations framework (AI providers first). Emitted by `AiProvidersTab.jsx`, shared by the client portal and the admin customer detail. Never put API keys, key fragments or provider error text in `meta`.

- **`integration_connected`**
  - `meta`: `client_id`, `provider` (`anthropic`/`openai`/`gemini`), `status`, `source` (`client_portal` / `admin_dashboard`)
  - Fired after a key passes its connection test and is saved.
- **`integration_credentials_replaced`**
  - `meta`: `client_id`, `provider`, `status`, `source`
- **`integration_tested`**
  - `meta`: `client_id`, `provider`, `status` (`connected`/`error`), `ok` (boolean), `source`
- **`integration_disconnected`**
  - `meta`: `client_id`, `provider`, `source`
- **`ai_model_config_updated`**
  - `meta`: `client_id`, `product` (`directory_maps`, or null for the organisation default), `feature` (null for the organisation default), `provider` (null = automatic), `model` (null when using the recommended model), `use_recommended`, `source`
  - Fired from `AiFeaturesConfig.jsx` on save. Never put prompts or keys in `meta`.

#### Assistant (Ask Pip preview)

The Ask Pip drawer uses local product knowledge and example replies. It sends no questions to a provider and does not inspect live settings. Only two interactions are logged, from `AssistantProvider.jsx`. Never record what the user types.

- **`admin_assistant_opened`**
  - `meta`: `actor_user_id`, `actor_contact_id`, `actor_role`, `actor_admin_scope`, `client_id`, `route_group` (e.g. `directory-search`), `trigger` (`topbar` / `shortcut` / `section` / `empty_state` / `error_state`), `source`
- **`admin_assistant_prompt_selected`**
  - `meta`: same actor keys, `client_id`, `route_group`, `prompt_id` (the canned prompt's id, never free text), `source`
  - Fired when a suggested prompt is clicked, not when free text is sent.

#### Claims

Claimed Directory Listings epic. Lets an organisation
represented in a directory claim, verify, and manage its own `directory_entries` row without becoming
a directory administrator — a claim grants rights to one directory item, never the directory. Gated by
the `claims` feature flag + the `maps.claims` commercial entitlement (`resolve_claims_entitlement()`).
These events were added to the catalogue in Phase 0, ahead of the tables/UI that emit them — Phases
1–8 have since built and wired up the whole epic (bar the Stripe follow-up). `claim_email_verification_sent`
and `claim_user_activated` are reserved but never emitted: the shipped flow collapsed domain verification
and magic-link sign-in into a single step, so there's no separate "verification email sent" moment, and
no distinct "first login" event beyond the already-emitted `claim_user_invited`/`claim_activated`. Fire
them if a future change reintroduces a distinct verification-email step or a "first login" moment worth
its own event — don't invent new names for either.

- **`claim_started`**
  - `meta`: `client_id`, `directory_id`, `directory_item_id`, `claim_id`, `created_by` (`self_service`/`admin`), `source`
- **`claim_email_verification_sent`**
  - `meta`: `client_id`, `directory_id`, `directory_item_id`, `claim_id`
- **`claim_email_verified`** / **`claim_verification_overridden`** (the latter also fires when an admin approves a manual claim request)
  - `meta`: `client_id`, `directory_id`, `directory_item_id`, `claim_id`, `verification_method` (`domain_email`/`admin_override`)
- **`claim_payment_started`** / **`claim_payment_completed`** / **`claim_payment_failed`**
  - `meta`: `client_id`, `directory_id`, `directory_item_id`, `claim_id`, `payment_type`, `error` (on fail)
  - Only emitted once the Claim Payments (Stripe) follow-up epic lands; the main epic's self-service flow activates without payment (see `claim_activated`'s `activation_reason`).
- **`claim_activated`**
  - `meta`: `client_id`, `directory_id`, `directory_item_id`, `claim_id`, `activation_reason` (`no_payment_required` / `payment_confirmed` / `admin_manual`)
- **`claim_user_invited`** / **`claim_user_activated`** / **`claim_user_removed`**
  - `meta`: `client_id`, `directory_id`, `claim_id`, `claim_user_id`, `role` (`owner`/`editor`)
- **`claim_ownership_transfer_started`** / **`claim_ownership_transferred`**
  - `meta`: `client_id`, `directory_id`, `claim_id`, `from_claim_user_id`, `to_claim_user_id`
- **`claimed_listing_updated`**
  - `meta`: `client_id`, `directory_id`, `directory_item_id`, `claim_id`, `changed_fields` (string[])
- **`claimed_listing_published`**
  - `meta`: `client_id`, `directory_id`, `directory_item_id`, `claim_id`, `trigger` (optional: `auto_on_activation` when fired automatically right after a claim goes active — self-service or admin-manual — rather than by someone clicking Publish themselves; absent for a manual click)
  - Fired by `publish_directory_item()` (see §5's item-only publishing isolation requirement) — never the general `map_published`/directory publish events, since a claim publish must never touch unrelated directory content.
  - Also fired automatically, best-effort, right after a claim reaches `active` (`ClaimLogin.jsx` for self-service, `DirectoryClaimsPanel.jsx`'s Activate button for admin) and right after **Revoke** (`trigger: auto_on_revoke`) — so the public page (claim button gone or back, provenance switched) reflects reality immediately rather than waiting on a separate manual Publish. A failed auto-publish never blocks activation or revoke itself.
- **`claimed_listing_ai_draft_requested`** / **`_generated`** / **`_failed`**
  - `meta`: `directory_id`, `directory_item_id`, `claim_id`, `mode` (`draft`), `error` (on fail)
  - Fired from the Listing Manager's Generate with AI button (`claim_listing_ai`). The draft only lands in the unsaved editor; saving fires `claimed_listing_updated`.
- **`claimed_listing_ai_prompt_viewed`**
  - `meta`: `directory_id`, `directory_item_id`, `claim_id`
  - Fired when a claim user opens the read-only drafting prompt.
- **`claim_suspended`** / **`claim_reactivated`** / **`claim_revoked`**
  - `meta`: `client_id`, `directory_id`, `directory_item_id`, `claim_id`, `reason` (optional, `claim_revoked` only)
- **`directory_claim_settings_updated`**
  - `meta`: `client_id`, `directory_id`, `changed_fields` (string[])
  - Fired from the directory admin's Claims → Settings sub-tab.

### 4) Rule for future features

When introducing a new admin capability:

- Add or reuse an `event_type` under the correct category above.
- Define the minimal `meta` keys needed to debug and to build reporting later.
- Prefer **two events** for multi-step operations: `*_requested` and `*_completed` (plus `*_failed`).
- Keep event names stable; extend via `meta` rather than creating near-duplicates.

### 5) Directory site visitor events (required)

Every new visitor action on a published directory site must record a row in `map_engagement_events` with `surface: directory_site`. That includes buttons, forms, filters, and other controls a visitor can use — not only page views.

- Add the `event_type` to the `map_engagement_event_type` check constraint (migration + rollback) before the page emits it. An insert with an unknown type is rejected.
- Document it in `docs/MAP_ENGAGEMENT.md` (when it fires, whether `listing_id` is set, typical `meta`).
- Do not put personal data in `meta` (no names, emails, message bodies, or phone numbers).
- Configuration of that feature in the admin or client portal still needs an admin event from the catalogue above. A visitor action and the admin action that configures it are two different events.

Directory Contact is the reference: `listing_enquiry_open` when **Contact** is clicked, `listing_enquiry_sent` when the email send succeeds, and `email_directory_settings_updated` when its settings are saved.

## Mandatory completion report

End each task with a concise account of the following. Combine items when useful. Mark anything unverified, pending or inapplicable accurately.

- Implementation and user-visible impact.
- Documentation updated, including architecture, privacy and deployment notes where applicable.
- Tests and checks run, results and any verification gaps.
- Deployment status by environment, including automatic frontend verification.
- Outstanding risks, decisions and follow-up work.
- Branch and PR link, check and merge status, and anything left uncommitted.
