# Discover Benchmarks · Technical design

[Product baseline v1.0](DISCOVER_BENCHMARKS.md) · [Delivery backlog](DISCOVER_BENCHMARKS_BACKLOG.md) · Proposed implementation, 24 December 2026

The first working increment ends with a saved benchmark population and a segment preview. It uses existing customer accounts and requires no provider calls. Subsequent increments freeze that population, execute research and release private reports. Names below describe proposed contracts. The repository contains no new schema or runtime changes from this design.

## Research configuration · Component 2

The upload library supersedes the earlier inline authoring proposal. Each customer owns `benchmark_resources` of five fixed kinds. Version rows in `benchmark_resource_versions` carry stable UUIDs, Markdown, name, description, filename, uploader and timestamp. Revision uploads lock the parent and check the latest UUID before assigning the next version. Archive is a resource flag. A future edition must pin a version UUID, never resolve a mutable latest version.

The authenticated `benchmark_library` command checks the enabled customer and existing manager or assigned author permission through `benchmark_methods`. List and history return metadata only. Reads check version ownership. Both tables have RLS and no direct browser grants. The worker and edition preview continue to use `benchmark_definitions`. The original structured definitions API is retained for compatibility, with read-only presentation in the new UI. No resource upload creates a run. See `supabase/tests/benchmark_library.sql`.

## Research configuration · Component 1

The implemented contract below supersedes the early population proposal. A customer owns each programme. An edition can represent a date, industry or cohort. Methodology and workflow selection belongs to the edition. The benchmark holds editable identity, purpose and location, language and currency preferences only. Existing rate, search and provider behaviour is unchanged.

Migration `20261227183000_benchmark_configuration.sql` retains the restricted `benchmark_workspace` RPC and RLS. Active enabled customers use the existing platform admin, primary contact, owner or manager checks. The inbox delegates to the assigned reviewer RPC. No new table grants. Settings and lifecycle writes check revision. Archive serialises against writes and rejects unsettled or live runs. Database triggers guard research, decisions, approvals and new grants. Audit logging, authorised reads and removal of access remain possible.

Edition saves accept explicit `included` UUIDs, validated within the locked benchmark. The server stores the complement in `excluded` for existing validation and execution queries. Direct additions and directory copies append newly added IDs to each unfrozen draft's exclusions and increment its revision. Existing rows require no population rewrite. Old clients must refresh before saving an edition. Frozen membership comes from run subjects. Legacy editions lack creation timestamps, so the list only identifies a latest edition when a timestamp exists.

Duplication is one transaction. A benchmark copy gets fresh organisation IDs mapped from the original, retaining local directory provenance. An edition copy inside a benchmark uses its existing local IDs. The copied method ID preselects a published version without copying the validation snapshot. Existing methodology steps supply sequencing. Neither copy carries execution, evidence, approvals, report data, participants' access nor budgets. See `supabase/tests/benchmark_configuration.sql` for isolation, membership and lifecycle fixtures.

## 1. Application boundary

Add a Benchmarks feature panel to the existing administrator and client shells. Follow [ClientDirectories](../src/pages/client/ClientDirectories.jsx) for workspace navigation and [DirectoryContext](../src/context/DirectoryContext.jsx) for presenting available actions. The server returns effective actions for the selected benchmark. On workspace change clear selections, pending requests and cached data keyed to the previous customer.

Use ordinary authenticated Supabase reads under RLS for permitted lists. Use transactional PostgreSQL functions for operations spanning multiple rows. Edge Functions handle provider credentials, controlled outbound requests and private document delivery. The browser submits identifiers and intentions. The server resolves the relevant customer, permissions and current revision.

A Memcom directory import illustrates the boundary. An operator previews matching entries, selects three and saves. The transaction validates the source and destination, copies three local records and records their origins. Later changes to the directory affect future previews. An edition captures the local values it uses, so subsequent edits to those copies leave historical assessments reproducible.

## 2. Relational design

Retain the existing text keys for clients, directories and directory entries, and UUIDs for authenticated users and category terms. Use UUIDs for new entities, UTC timestamps for events, numeric amounts in a single declared budget currency and integer revisions for optimistic concurrency. Use structured JSON only for versioned definitions, typed snapshots and validated tool payloads. Keep authorisation, joins, money and state in relational columns.

| Proposed records | Keys and invariant |
|---|---|
| `benchmarks` | id, client_id, name, state, revision. One owner. Index client_id and state. Archive preserves edition history. |
| `benchmark_organisations` | id, benchmark_id, name, website_url, location, revision. Unique pair (benchmark_id, id) for scoped foreign keys. Direct entry needs no source. |
| `organisation_sources` | benchmark_id, organisation_id, directory_id, entry_id, copied_at. Unique (benchmark_id, directory_id, entry_id). Retain source identifiers as provenance if the original disappears. |
| `organisation_classifications`, `benchmark_segments` | Local field keys, copied term labels and typed values. Segment stores a validated predicate over local fields. Preserve missing values explicitly. |
| `methodologies`, `skills` and their version tables | Root belongs to a customer. Unique (root_id, version_number). Published content is immutable. Steps reference exact skill versions in the same customer and form an acyclic graph. |
| `benchmark_editions` | Unique (benchmark_id, edition_number). Pin published methodology, source revision, scoring and disclosure rules. One released comparison set per edition. |
| `edition_organisations`, `edition_segments`, `edition_segment_memberships` | Snapshot values, predicates and evaluated membership. Both ends of each membership must reference the same edition. Count each organisation once overall even where segments overlap. |
| `benchmark_participants`, `benchmark_access_grants` | Participant links a local organisation to the benchmark. Grant names a user UUID, action, benchmark and optional narrower organisation or report scope, issuer, expiry and revocation. Validate scope per action. |
| `research_runs`, `research_tasks`, `research_attempts` | Run references edition and mode. Unique task per (run, subject, step). Unique attempt per (task, attempt_number). Index ready tasks by state and next eligible time, leased tasks by expiry. |
| `research_budgets`, `research_cost_reservations` | Budget holds cap, currency, settled spend and outstanding amount. Unique reservation per billable attempt. Retain quoted price inputs and settlement reference. |
| `evidence_captures`, `research_findings`, `finding_evidence` | Capture belongs to an attempt. Links classify evidence as supporting or contradictory. Enforce same run and subject at each link. |
| `benchmark_scores`, `benchmark_aggregates` | Store per-question and dimension results with rule version, coverage and calculation inputs. Aggregate key includes edition, comparison set, metric and optional segment. |
| `report_versions`, `release_approvals`, `research_run_events`, `access_events` | Pin report audience, inputs, output digest and version. Approval binds reviewer, time, exact version and digest. Append events for transitions, privileged reads and grant changes. |

Use composite foreign keys when a child carries multiple scope identifiers. For example, a report for organisation A in benchmark B references (B, A) in benchmark_organisations and (B, edition_id) in benchmark_editions. A valid identifier from another resource cannot satisfy those relationships. Treat a local copy and its source as independent lifecycles.

## 3. Permissions and commands

Reuse [existing session handling](../src/context/AuthContext.jsx). Assess permissions using the authenticated user, active customer, active resource and current assignment. Customer staff use their workspace membership. Participants use a direct user grant to the requested report or local organisation. This avoids selecting a participant's workspace from a single contact lookup. Existing listing claims can support verification. Grant creation remains an explicit manager action.

| Action | Authority | Required boundary |
|---|---|---|
| Configure or import | Manager or assigned editor | Destination edit plus source directory read for every entry |
| Author and publish methodology | Author | Customer workspace and owned versions |
| Start or control run | Assigned operator | Approved budget and permitted benchmark |
| Inspect evidence | Assigned operator, reviewer or service staff | Assigned scope, recorded purpose and access event |
| Approve and release | Designated reviewer | Exact reviewed version and applicable approval policy |
| Read report | Granted reader | Released version, current grant and matching audience |
| Issue or revoke grant | Manager | Scope within managed benchmark, recorded issuer |

Apply policies to base tables and protected storage. Keep participant views limited to released report content. Check access on every download through a private endpoint with private, no-store responses. Revocation affects subsequent requests. Files already downloaded cannot be recalled. Restrict privileged RPC execution to intended callers, pin the search path and derive user identity on the server. Workers accept verified internal dispatch and operate on leased task IDs.

### Proposed command contracts

Each mutating command records an actor and request key. Scope retries by actor, action and target, compare the payload digest and return the prior result on an identical authorised retry. Reject changed payloads under the same key. Recheck permissions before returning saved responses.

| Command | Transaction and response |
|---|---|
| preview_population | Resolve permitted directories, apply filters and return selectable IDs, field preview, duplicate flags and source revisions. |
| copy_entries | Lock destination revision, validate all selections and source revisions, copy approved fields and classifications, then return local IDs and skipped repeats. A stale or inaccessible selection aborts the batch. |
| freeze_and_start | Validate edition revision, published steps, routes and budget approval. Snapshot population and memberships, create run and tasks, then return run ID and count. Empty selection returns a validation error before freezing. |
| assess_against_edition | Require a released edition and local subject. Snapshot this subject separately and reference the released comparison set. Return an individual run ID without adding a cohort member. |
| control_run | Compare current state and revision before pause, resume or cancel. Return state and pending in-flight count. |
| approve_release | Validate audience, coverage, disclosure checks, reviewer and digest in one transaction. Record approval and publish the private version to its authorised audience. |
| grant_access / revoke_access | Validate scope, record actor and reason, change the grant and append the event atomically. |

For imports start with name, public website, selected location fields and selected labels from [entry_category_terms](../supabase/migrations/20260714130000_create_categorisations.sql). Allow the operator to map differently named classifications to local fields. Exclude free-form HTML, personal contacts, ownership, grants and research from the copy. Repeated sources are idempotent. Similar names or domains produce suggestions for manual resolution.

## 4. Durable execution

Use the existing scheduled Edge Function pattern from [process_entry_content_jobs](../supabase/functions/process_entry_content_jobs/index.ts). Register research capabilities in the [AI feature catalogue](../supabase/functions/_shared/ai/features.ts). Resolve customer credentials through the [gateway](../supabase/functions/_shared/ai/gateway.ts). Add a search adapter contract for query, result limit, source metadata, usage and charge. Pin provider, model, limits and price schedule at approval. Resolve secrets at invocation time.

| Entity | Transitions |
|---|---|
| Edition | Draft → frozen → under review → released. A failed run leaves a frozen edition available for controlled retry. |
| Run | Queued → running → awaiting review → completed. Pause stops dispatch, resume rechecks prerequisites. Cancellation drains outstanding attempts before closing. Terminal failures retain their history. |
| Task | Waiting for dependencies → ready → leased → succeeded. A transient failure schedules a bounded retry. Permanent failure blocks dependants and raises a review item. |
| Attempt | Reserved → dispatched → settled. An uncertain external outcome enters reconciliation with its reservation held. |
| Report | Draft → reviewed and released → superseded. Revisions create a fresh draft with an independent approval. |

Claim ready work with row locking and skip locked rows. Increment a lease generation on each claim. A stale worker cannot commit findings over a newer lease. Preserve late billing receipts by attempt ID for reconciliation. Persist the next eligible time for bounded backoff. Sweep expired leases and recompute run status independently of worker completion, including runs with no remaining tasks. Surface stalled tasks, uncertain charges, missing evidence and overdue reviews in the workspace.

**Budget example.** With £100 authorised, £74 settled and £18 reserved, £8 is available. Two £6 requests race. Lock the budget row, check the remaining amount and reserve £6 for the first request. The second waits for settlement or an approved increase. If the first costs £4, £4 remains available. Apply the same check to retries and search calls. Treat a provider’s maximum billable request as the reservation bound. If a bound is unavailable, pause before dispatch.

Commit the reservation and attempt before external I/O. Use an attempt-specific provider idempotency key where available. A crash after dispatch requires provider reconciliation before any repeat charge. Settle once against the reservation and reconcile [usage events](../supabase/migrations/20261005120000_integrations_ai_gateway.sql) separately. Unexpected overages stop further dispatch and alert the operator. The cap controls authorised dispatch. Provider-side billing discrepancies require reconciliation.

## 5. Evidence and release

Public retrieval accepts approved HTTP(S) destinations only. Validate resolved addresses and redirect targets at connection time, bound response size and time, and isolate retrieved text from instructions. Use typed tool outputs, approved operations and schema checks. Test against the existing [research validation suite](../supabase/functions/_shared/entryResearch_test.ts). Keep excerpts and logs limited to what the methodology needs.

Trace every score through its question, calculation rule, finding, evidence link and dated capture. Record URL, retrieved time, source date when known, permitted excerpt and content hash. A missing observation carries a reason. Apply the published rule for exclusion or adjustment and record the denominator. For example, a rule excluding missing values gives 75% for observed scores 1 and 0.5 out of 1 with a third missing, and reports coverage of 2/3. A zero denominator yields insufficient evidence.

Release only approved values. Evaluate suppression over the whole report, including overlapping groups and differences between visible totals. Where disclosure rules are unresolved, keep affected comparisons in draft. A later assessment reads the exact released aggregate version and dates its own evidence separately. If a pinned provider is unavailable, surface the incompatibility for review rather than silently changing the method.

Private release writes to protected storage and the participant view. The [directory generator](../supabase/functions/generate_directory_site/index.ts), public search and custom-domain routes continue reading their existing public sources. Test generated content and anonymous responses with distinctive private fixture values.

## 6. Rollout and recovery

Deliver additive migrations with RLS, grants, rollback notes and verification in the same increment. Follow [migration guidance](DATABASE_MIGRATIONS.md). Enable the existing feature flag and entitlement for a staging test customer first. Use synthetic fixtures and fake provider receipts for concurrency and recovery tests. Monitor queue age, expired leases, held funds, overspend exceptions, denied access and approval history. Keep evidence and credentials out of operational logs.

For rollback, disable new starts, stop dispatch, reconcile outstanding calls and retain released versions and audit history. Re-enable only after checking queued work and outstanding reservations. The [backlog](DISCOVER_BENCHMARKS_BACKLOG.md) identifies the decisions needed before production use.
