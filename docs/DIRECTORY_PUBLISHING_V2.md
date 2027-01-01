# Directory Publishing V2

Implementation plan · Proposed · 1 January 2027 · Baseline `5078134`

A directory publisher should be able to answer three questions before pressing Publish. What will change? What will stay private? Which parts of the website will be rebuilt? After publication, history should answer the same questions for the release that actually went live, within the viewer's permissions.

**Release rule.** Start with the live directory. Replace only the revisions explicitly selected and authorised for this release. Rebuild affected files from that combination. Only an active claim owner acting through the listing workflow may release new content for that claimed listing. A directory-wide publish always excludes claimed drafts, even when the publisher also owns a listing.

## Delivery sequence

Each numbered story is a candidate for a separately tested PR. Deliver behind a per-directory switch until the rollout gates pass. Story criteria are proposed tests, not results. P0 protects ownership and live state. P1 completes the publishing experience. Both are required for general availability.

| Epic | Priority | Requires | Exit condition |
|---|---|---|---|
| E1 · Ownership and access | P0 | None | Every entry point enforces the same boundary |
| E2 · Revisions and migration | P0 | E1 policy | Every live item has a verified source or an explicit hold |
| E3 · Planning and differences | P0 | E1, E2 | Review and execution use one plan |
| E4 · Generation and activation | P0 | E2, E3 | Partial releases are isolated and failures leave live intact |
| E5 · Publishing workspace | P1 | E3 contract, E4 for execution | Both portals can review, preview and publish |
| E6 · Listing Manager | P0 | E1–E4 | Owners can release one listing safely |
| E7 · History and recovery | P1 | E2–E4 | Successful releases are explainable and reversible |
| E8 · Rollout and operations | P0 | Start with E1, finish after E7 | Staging evidence supports a controlled rollout |

### Where to start

- Compare the original [Directories specification](./DIRECTORIES.md) with [the publication client](../src/lib/directoryPublications.js). The client builds a configuration snapshot. The status calculation compares active rows and settings against a shared timestamp. Neither establishes the exact live content of each item.
- Trace [the status panel](../src/components/shell/DirectoryPublishStatus.jsx), [Publishing](../src/components/directories/DirectoryPublishPanel.jsx), [the focused editor](../src/components/blockEditor/FocusedBlockEditor.jsx) and [Listing Manager](../src/lib/claimManager.js). The main panel starts generation after creating the version. Individual actions have separate paths.
- Inspect [generation scopes](../supabase/functions/generate_directory_site/index.ts) and [access checks](../supabase/functions/_shared/supabase.ts). The generator reads editable rows. A style request without a manifest can fall through to a full build. The item helper allows directory access or active claim membership without requiring the owner role. Verify deployed policies separately before rollout.

## E1 · Ownership and access

### E1.1 · Enforce owner-only publication

As a listing owner, I can keep saved changes private while the directory team continues publishing the site.

**Acceptance criteria**

- A server-side check resolves the tenant, directory, item, current claim, active membership and owner role from authenticated records. A removed member, editor, unrelated owner, directory contact or platform admin cannot publish a claimed draft through any route.
- Exercise direct RPCs, generation scopes including bulk and single-page calls, editor actions, restore, retry and background jobs. Forged IDs, mixed tenants and missing identities fail before any writes. A service job may render approved revisions only.
- Global selection excludes protected items automatically. Explicitly submitting a protected revision fails the whole request. A dual-role user must choose the owner workflow. Verify no partial writes or draft details in errors.
- Until a verified live source exists, block any operation that could rebuild protected content from editable data, including derived listings. Explain the hold to authorised operators.

### E1.2 · Define who controls each field

As a directory manager, I can change the site's presentation without taking control of a business's content.

| Proposed authority | Fields and actions |
|---|---|
| Directory publisher | Shared CSS, layout, navigation, directory pages, taxonomy definitions, directory SEO and site features |
| Claim owner | Listing text, contact details, media, links, products, blocks, listing SEO and listing-specific presentation |
| Claim editor | Save and preview authorised drafts only |
| Moderator | Hide or suspend with an audited reason, without approving new content |

**Acceptance criteria**

- Record a field-by-field policy for shared and listing data, including slugs, category assignments, custom fields and visibility. Treat undecided listing fields as protected. A shared template cannot reveal a previously private field.
- Test CSV, sync, AI writes, bulk edits and page restoration against the same policy. Report protected skips by count. No import can reset ownership or promote a draft.
- Enforce read isolation in RLS, privileged functions, preview responses and media access. Directory users see public values and an ownership indicator only. Verify tenant isolation with two customers and overlapping roles.

### E1.3 · Protect ownership transitions

As an owner, I can transfer or suspend a claim without accidentally publishing private work.

**Acceptance criteria**

- Activation preserves the last public revision. An unpublished claimed item stays absent. Replace automatic content publication on activation and revocation with a claim banner and provenance refresh from approved data.
- Suspension freezes owner publishing. Transfer invalidates the previous owner's plans and sessions for this action. Revocation quarantines private drafts and starts directory editing from the last public revision. Reactivation requires fresh authority.
- Repeat each transition between review, build and activation. Reject stale authority at activation. A moderation hide overrides cached pages, indexes and restores until explicitly lifted.

## E2 · Revisions and migration

### E2.1 · Preserve the complete approved item

As a publisher, I can rebuild the live site tomorrow without picking up edits saved today.

**Acceptance criteria**

- Keep editable records. Store immutable, schema-versioned revisions keyed by tenant, directory, component and stable item ID. Include ordered blocks, relationships, tags, links, media versions and public visibility needed to render the item. Pin shared dependencies by revision.
- Track the live revision per item, release membership and explicit removals. Enforce directory-scoped references and uniqueness. A deleted draft row cannot destroy the previously published revision.
- Changing three entries in a 50,000-entry fixture creates three new entry revisions. Reuse unchanged content and assets. Replacing an image at its original URL cannot mutate an old release.
- Separate restricted revision data from analytics. Document retention, erasure and asset cleanup. A purged revision is unavailable for restore and cannot be resurrected by an older release.

### E2.2 · Establish a trustworthy baseline

As an existing customer, I can adopt V2 without releasing drafts or losing live pages.

**Acceptance criteria**

- Inventory live routes, assets, known publications and generated files per directory. Reconcile against independently verified public output. Timestamps alone are insufficient evidence. Record matched, absent and unresolved items separately.
- Preserve unmatched live files and hold affected rebuilds until reconciled. Never copy an uncertain draft into the baseline. Require owner approval for unresolved claimed content. Retain legacy versions labelled “Settings only” where content evidence is unavailable.
- Rehearse twice in staging. The second run creates no duplicates. Compare route sets, public values, claims, row counts, RLS and orphan checks before and after. Explain expected new revision rows separately from unchanged source counts.
- Supply paired migration and rollback files, a transactional dry run and integrity queries following [database procedures](./DATABASE_MIGRATIONS.md). Rollback preserves edits and never re-enables an unsafe publishing path.

## E3 · Planning and differences

### E3.1 · Calculate what is ready

As a publisher, I can trust the pending count after any partial publication.

**Acceptance criteria**

- Compare normalised saved values against each live revision. Ignore operational timestamps and preserve meaningful order. Track new, modified, hidden, removed and restored items, including related-record-only edits. Saving the live value again clears the difference.
- Count each selectable unit once. Show field counts separately. Group imports by batch and paginate results. A deleted item remains pending until its public removal succeeds.
- Return ready, blocked and protected totals separately. Never disclose whether an owner has saved a draft to a directory publisher. An owner-only release or a CSS release leaves all unrelated differences intact.
- Use write notifications for fast refresh and reconciliation to catch missed updates. A failed comparison displays “Status unavailable” and disables publication until refreshed.

### E3.2 · Select components and calculate affected files

As a publisher, I can choose a small change and understand its consequences.

| Selectable unit | Required impact to evaluate |
|---|---|
| Appearance | CSS variables, fonts and shared stylesheet |
| Structure | Header, footer, navigation and every page using them |
| Templates | Dependent entry or content pages, using approved values |
| Entries | Selected pages, cards, listing results and public feeds |
| Content pages | Selected routes, navigation references and discovery files |
| Categories and filters | Facets, assignments, cards and affected routes |
| SEO and discovery | Metadata, canonical links, redirects, sitemap and llms.txt |
| Features | Search, enquiries, claim controls, scripts and affected markup |

**Acceptance criteria**

- Distinguish an approved input change from a file that must be regenerated. A new entry using an unpublished category prompts for explicit inclusion or blocks that selection. Never silently include another draft.
- CSS-only updates write only the required style assets when compatible. A markup-dependent option explains the wider rebuild. Missing baseline or manifest requires an explicit initial release or safe rebuild.
- A renamed slug updates valid redirects and removes stale paths. Hidden and deleted items disappear from all relevant outputs. Test noindex separately from removal according to the directory's visibility rules.

### E3.3 · Bind review to execution

As a reviewer, I can be sure the version I approved is the version released.

**Acceptance criteria**

- A server-generated plan records actor, directory, live release ID, selected saved revision IDs, authority versions, dependencies, impact counts, warnings and expiry. Preview and submission reference this same plan.
- Recheck access, base release and selected inputs on submission and activation. If selected content changed, show what needs re-review. An unrelated edit remains pending. Never silently substitute the newest draft.
- Duplicate submission returns the same job. Concurrent directory and owner publications cannot overwrite each other. The losing plan must refresh against the winning release.

## E4 · Generation and activation

### E4.1 · Render from the approved release

As a visitor, I see consistent published information wherever a listing appears.

**Acceptance criteria**

- Resolve each input from the approved selection or the previous live revision. Replace editable-row reads for publishable fields across full, incremental, style, feature, entry, page, claim and maintenance paths. Keep operational checks such as suspension current.
- Publishing a template over an owner's unpublished description renders the new template with the previous description. Publishing one listing rebuilds cards and indexes from that listing plus other live revisions only.
- Audit linked maps, AI search, public queries, feeds, metadata and asset URLs. Use a unique private draft marker and verify its absence on every public surface. Record any separate publication contract and block rollout where leakage remains possible.

### E4.2 · Activate a complete release

As an operator, I can retry a failed build while visitors continue using the last successful version.

**Acceptance criteria**

- Persist requested, building, validating, live, failed and superseded states. Stage changed files under an isolated release ID and reference unchanged immutable assets. Validate required paths, checksums, removed routes and references before activation.
- Use a conditional switch of the live release pointer and associated revision references in one transaction. Resolve requests through the active manifest. Test custom domains, middleware, CDN caches and versioned asset references across the switch.
- Inject an upload failure, validation failure and competing activation. None advances the live version, clears pending changes or emits success. Retry requires valid authority and inputs. Clean abandoned files without deleting shared assets.
- “Rebuild live site” regenerates only approved revisions. Record an operational job and renderer version without consuming drafts or claiming an editorial change.

## E5 · Publishing workspace

### E5.1 · Show actionable status in both portals

As a client or administrator, I can open the status panel and see precisely what I can release.

**Acceptance criteria**

- Show never published, up to date, pending, publishing, failed and unavailable states. Show the last successful version and time independently of the latest attempt. Link to the same directory's Publishing screen.
- Refresh after in-place saves, navigation, claim changes and job completion. The sidebar count matches Ready to publish for that actor. No private draft count appears.
- Use the shared UI kit, keyboard navigation, accessible status announcements and mobile layouts. Test both portal routes and read-only permissions.

### E5.2 · Review and select changes

As a publisher, I can compare proposed changes and leave unfinished work out.

**Acceptance criteria**

- Ready to publish groups selectable changes by component. Expand to see item, change type, permitted author or import source, changed fields and live versus saved values. Render safe rich text and image comparisons.
- Support search, filtering, pagination, individual selection and explicit selection across all results. Show the exact count when filters change. Distinguish “Publish all changes” from “Publish selected”. Disable empty and invalid submissions.
- Confirm additions, removals, affected files, protected exclusions and changes left pending. If eligible changes are blocked, explain them and require an explicit valid subset. Accept an optional release note.
- First publication shows prerequisites and excludes unapproved claimed listings. Returning from the focused editor preserves directory context and refreshes the plan.

### E5.3 · Preview and follow a release

As a reviewer, I can preview selected changes and track publication after leaving the screen.

**Acceptance criteria**

- Render the proposed combination using the production renderer, including shared dependencies. Require authenticated, expiring access. Prevent public caching, indexing, visitor tracking and real enquiry submissions in preview.
- Show progress and restore the job after reload. On success link to the live site and history. On failure show a safe reason, previous live version and retry action. Recalculate remaining changes in either case.
- Reject stale previews and explain the refresh. Test two tabs editing the same item and another tab editing an unrelated item.

## E6 · Listing Manager

### E6.1 · Publish my own listing

As an active owner, I can review and publish one saved listing without releasing the directory team's work.

**Acceptance criteria**

- Listing Manager and the focused entry editor use the same permission check and plan. Editors can save and preview according to policy. Only owners see an enabled Publish action. Direct submission by an editor is denied.
- Show the current public listing, saved differences, dependent outputs and any directory-first prerequisite. A successful release refreshes the public page, cards and indexes using live shared branding.
- With two claims and pending directory CSS, publish one listing. The other listing and CSS remain unchanged. Revoking membership during the job prevents activation and invalidates preview access.

## E7 · History and recovery

### E7.1 · Explain every attempt and successful release

As a directory publisher, I can find who published what, when and why.

**Acceptance criteria**

- Show version, live time, actor appropriate to the viewer, scope, note, result and counts. Separate failed attempts from successful versions. Search or filter by date, item, actor and component.
- Store before and after revision references at activation. Expand a version to see added, changed and removed items, field differences, dependencies and generated file counts. Later edits cannot change the historical comparison.
- Record owner publications without exposing private notes, personal actor details or unpublished drafts to directory staff. Restrict history queries by tenant and role. Label legacy limitations and erased content explicitly.

### E7.2 · Restore safely

As a publisher, I can undo a release, component or individual item without overwriting unrelated changes.

**Acceptance criteria**

- Build a new plan from historical approved values and current ownership. Show conflicts, removed assets, protected skips and dependent outputs. Preserve current drafts and warn when they will still differ after restore.
- Directory restore leaves currently claimed content untouched, including claims acquired since the target version. Only a current owner can restore eligible listing revisions within their authorised ownership period.
- A successful restore creates a new version linked to its source. Validate hidden listings, expired permissions, unavailable revisions, slug collisions and schema incompatibility. A failed restore leaves the current site intact.

## E8 · Rollout and operations

### E8.1 · Monitor releases without collecting draft content

As support staff, I can diagnose a failed publication without reading customer drafts.

**Acceptance criteria**

- Record structured requested, completed and failed events with the established actor, tenant, source and request fields, directory ID, job ID, scope, counts and safe error codes. Reuse existing publication and claim events where appropriate. Emit completion once after activation.
- Keep notes, diffs, personal data, URLs containing private tokens and full payloads out of analytics. Review [engagement tracking](./MAP_ENGAGEMENT.md) for changed visitor controls. Document new event types in the catalogue.
- Track queue time, build duration, failed activations, stale plans, unresolved baselines and orphaned assets. Establish thresholds from staging measurements before enabling customers. Provide a support procedure for stuck jobs and failed verification.

### E8.2 · Prove readiness and roll out by directory

As a release manager, I can enable V2 gradually and stop safely.

**Acceptance criteria**

1. Run the planner in read-only comparison mode against representative directories. Investigate every unexplained difference. Record baseline latency, files written and storage growth for small and 50,000-entry fixtures.
2. Rehearse migration, rollback and the matrix below on staging. Test both portals, Listing Manager, anonymous public views and direct server calls. Record expected versus observed results, job IDs and sanitised evidence.
3. Enable an internal pilot only after backend staging sign-off and explicit production authorisation. Verify public routes after frontend merge. Expand by cohort only with no unresolved exposure, missing routes or unexplained changes.
4. On exposure, inconsistent output or ownership failure, stop new publications, invalidate pending plans and keep serving the last verified safe release subject to current moderation. If necessary restrict affected routes. Never revert to rendering mutable drafts. Reconcile failed jobs before resuming.
5. Update architecture, permissions, privacy and retention records, feature inventory, user guide, Ask Pip topics and deployment log alongside implementation. Verify help links and answers in each affected portal.

## Release regression matrix

Use two tenants, two claim owners, a removed member, an editor, a dual-role publisher and an anonymous visitor. Compare live revision IDs, public responses and pending counts before and after each action.

| Fixture and action | Required result |
|---|---|
| CSS plus 20 pending entries, publish CSS | Only style changes go live, 20 entries remain ready |
| Five edited entries, select one | Four remain ready, cards and search reflect only the selected edit |
| Global publish with a claimed private marker | Marker absent from every public surface and staff diff |
| Claim owner releases one item during a layout edit | Live layout retained, layout edit still pending |
| Publish layout over an owner draft | New layout renders approved listing content |
| Remove, hide, rename and revert separate entries | Correct route, redirect and pending state for each |
| Stale owner, foreign tenant or editor submits a plan | No writes, no private response data |
| Claim activated between preview and activation | Stale plan rejected, prior release retained |
| Fail an upload then retry twice | One successful activation, no mixed assets or duplicate success |
| Restore an old release after ownership transfer | Current protected listing and unpublished work preserved |
| Rebuild with no manifest and pending drafts | Safe verified baseline required, no implicit draft release |
| Migrate uncertain live content twice | Public output preserved, holds retained, no duplicate revisions |

## Product decisions before implementation

| Decision | Recommended default | Resolve before |
|---|---|---|
| Staff editing of claimed fields | Restrict editing to authorised claim members, keep moderation separate | E1.2 |
| Listing slugs, custom fields and category assignments | Protect until each field has an agreed authority | E1.2 |
| Previous owner's private drafts | Quarantine on transfer or revocation, define access and deletion period | E1.3 |
| Historical retention and erasure | Agree retention with privacy owner and test irreversible redaction | E2.1 |
| Release numbering | One directory sequence for successful releases including owner actions, separate job IDs for attempts | E4.2 |

Scheduling, editorial approval chains and release notifications are follow-up work. They can reuse the plan and activation checks once the core release gates pass.
