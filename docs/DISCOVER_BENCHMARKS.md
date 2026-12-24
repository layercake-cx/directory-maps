# Discover Benchmarks

**Functional Specification and Technical Architecture · v1.0 · 24 December 2026**

Implementation planning baseline for Discover. Sections 1–4 define product behaviour. Sections 5–7 propose how to deliver and verify it. Repository references describe the code reviewed at `89180ce`. Proposed records and workflows are design guidance, not a deployed schema.

## 1. Product outcome

A customer can research a population of organisations using public information, review the evidence and release a benchmark edition. An organisation can then receive a private report comparing its own performance with that edition.

**Example — Memcom.** A manager selects associations from Memcom’s directory, adds an association directly, defines segments and chooses a methodology. An operator approves a research budget. Discover collects evidence and calculates scores. A reviewer approves the edition. A later applicant can receive a report against that edition while the original comparison figures stay fixed.

The same workflow supports customer self-service, a Layercake-managed service and an authorised third-party operator working in the customer's workspace.

## 2. Functional specification

### 2.1 Customer and data architecture

Discover Benchmarks uses the existing multi-tenant customer workspace. Each benchmark has one owning customer (`clients`). A customer can operate several benchmarks, each with its own editions, research and reports. The platform supplies common reference data through datasets explicitly loaded at system level.

An organisation is a business, government body, charity, association or similar entity. Its record belongs to the map, directory or benchmark where it appears. A benchmark can take individual copies from one or more of the customer's directories or accept direct entries. Each copy has its own identifier, editable fields and source reference. Later edits apply to the record being edited.

Customer membership and explicit resource permissions determine what a person can do. For example, the same email address may manage an entry on UK Associations, manage another on Memcom and read a Memcom report. Each permission is granted and revoked independently. Each workspace sees its own records and activity.

### 2.2 Set up a benchmark

1. Create a benchmark in the current workspace. Give it a name, purpose and responsible operator.
2. Select eligible directories, filter by existing categories or fields, and preview the organisations and fields to copy. Allow direct entry alongside imported records.
3. Copy selected organisation details and classifications. Retain source directory, entry identifier and copy time. Keep access grants, claims and research with their original resource. Flag repeated source selections for review and let the operator resolve ambiguous matches locally.
4. Define segments using benchmark fields and copied classifications. Preview membership, overlaps, missing classifications and population counts.
5. Create an edition, select a published methodology version and review the population, providers and cost estimate. Freeze the comparison population, inputs and segment memberships at the start of the approved run.

### 2.3 Methodologies and skills

Layercake, customer and third-party authors use their existing logins to create and publish methodologies in authorised workspaces. A draft defines dimensions, questions, evidence criteria, skill sequence, scoring rules, weights, missing-data treatment and report sections. Validate these before publishing. Changes to a published version create a new draft.

A skill is a versioned set of instructions executed by Discover. An author selects approved search, public-page retrieval and model tools, defines input and output fields, and sets evidence, time, retry and cost limits. Discover validates each result before the next step. The runtime executes registered operations only. Source text is evidence and cannot change permissions, instructions or tool limits.

### 2.4 Run and review research

The customer supplies and funds its configured LLM and search providers. Show the estimated cost, currency, maximum spend and any missing prices before approval. Require a bounded cost for each operation before dispatch. Operators can start, monitor, pause, resume or cancel work. Closing a browser leaves the run intact.

For each organisation and question, preserve the evidence, retrieval time, findings, confidence, contradictions and gaps. Distinguish insufficient evidence from a low score. Apply the edition's scoring rules consistently. Route incomplete or conflicting findings to review. Record each review decision and the result version it covers.

Research belongs to the benchmark that commissioned it. Fresh research for another benchmark runs in that benchmark’s context. Any future Layercake analysis across customers requires separate review and explicit permission from each contributor. It falls outside v1.0.

### 2.5 Editions and reports

| Output | Contents | Release audience |
|---|---|---|
| Individual | Organisation scores, supporting explanation, recommendations and eligible comparisons | Authorised representatives of that organisation |
| Segment | Aggregated measures, sample size and comparison with the edition | Authorised readers of the segment report |
| Overall | Edition-wide measures, coverage, limitations and trends within the edition | Authorised readers of the overall report |

Segment and overall reports present groups without named rankings or identifiable individual results. Apply disclosure rules to small cohorts, overlapping filters and totals from which a hidden score could be calculated. Suppress unsafe comparisons and explain why they are unavailable.

Human approval is required before each release. Pin the approved report to its exact inputs, results and edition. A changed draft requires fresh approval. Preserve earlier releases when issuing a corrected version. Participant appeals and self-service corrections are outside this release.

**Later individual assessment.** Use the selected edition's methodology and frozen comparison figures. Record the organisation's own assessment date separately. The new report has its own evidence, approval and access grant. Its score leaves the edition’s original population and aggregates unchanged.

## 3. Access and permitted use

Use Discover's existing sign-in arrangements. Authentication changes, including MFA and additional verification prompts, belong to the future cross-application initiative. They are outside the initial release and its prerequisites.

| Capacity | Permitted activity within the assigned scope |
|---|---|
| Customer manager | Configure benchmarks, operators, participants and budgets |
| Methodology author | Draft, validate and publish methodologies and skills |
| Research operator | Run research, resolve failed tasks and inspect assigned work |
| Designated reviewer | Inspect findings and individual results for quality assurance and approve releases |
| Organisation representative | Read released reports explicitly granted to that representative |
| Layercake service staff | Perform assigned delivery, review or support work for the customer |

These are permissions that existing users can hold together. A listing claim can help identify an applicant. An authorised manager confirms the representative and grants access to the specific benchmark organisation and report scope. Check current grants on every retrieval, including downloads. Record who inspected individual information, when and for what operational purpose.

Individual data is available for delivery, quality assurance and support. Commercial exploitation, including sales targeting, upselling and resale, is prohibited. Customer administration alone confers management access. Inspection of private results requires the relevant operational assignment.

## 4. Commercial scope

Expose Benchmarks through the existing feature and customer entitlement framework. Account for provider spend independently of participant access. Reserve a future paid-participation option in the design. V1.0 grants participation through the authorised workflow and requires no participant checkout, payment enforcement or billing integration.

## 5. Technical architecture

### 5.1 Integration and reuse

Add Benchmarks beside Maps and Directories in the React workspace. Use the existing shell, page headers, controls, task indicator and chart library. Suggested navigation follows the work from Overview, Organisations and Segments through Methodology, Research, Review, Reports and Settings.

| Area | Existing foundation | v1.0 change |
|---|---|---|
| Interface | [AppShell](../src/components/shell/AppShell.jsx), [UI controls](../src/components/ui/), [TaskIndicator](../src/components/shell/TaskIndicator.jsx), [Recharts dependency](../package.json) | Reuse components and add benchmark screens |
| Customer access | [Tenant policies](../supabase/migrations/20260520100000_tenant_scoped_rls.sql), [directory permissions](../src/context/DirectoryContext.jsx), [archive handling](../supabase/migrations/20261117150000_archive_and_restore.sql) | Extend resource grants and enforce them in database policies and server actions |
| Population | [Directories](../supabase/migrations/20260714120000_create_directories.sql), [categories](../supabase/migrations/20260714130000_create_categorisations.sql), [copy precedent](../supabase/migrations/20260917210000_create_directory_from_map_carries_filter_fields.sql) | Copy selected fields and freeze edition membership |
| Participation | [Claims](../supabase/migrations/20260923130000_create_claims_schema.sql), [manual review](../supabase/migrations/20261111100000_manual_claim_review.sql) | Reuse verification patterns and add scoped report grants |
| Providers | [Gateway](../supabase/functions/_shared/ai/gateway.ts), [routing](../supabase/functions/_shared/ai/resolve.ts), [Vault and usage schema](../supabase/migrations/20261005120000_integrations_ai_gateway.sql) | Register research capabilities and add selectable search adapters |
| Execution | [Content worker](../supabase/functions/process_entry_content_jobs/index.ts), [stale run recovery](../supabase/migrations/20261223120000_reconcile_stale_ai_bulk_runs.sql) | Build persistent multi-step runs, reservations and recovery |
| Evidence | [Listing research](../supabase/functions/_shared/entryResearch.ts), [private entry notes](../supabase/migrations/20261115120000_directory_entry_research.sql) | Add versioned evidence, relationships and scoring |
| Reporting | [Directory revisions](../supabase/migrations/20260827120000_directory_publish_foundation.sql), [static generator](../supabase/functions/generate_directory_site/index.ts) | Build a separate private report release path |
| Commercial | [Entitlements](../src/context/EntitlementsProvider.jsx), [customer entitlement RPC](../supabase/migrations/20260820150000_add_get_client_entitlements_rpc.sql) | Add feature entitlement and defer participant billing |

### 5.2 Proposed PostgreSQL records

Names below illustrate responsibilities. Final migrations should follow repository conventions.

| Records | Relationship and purpose |
|---|---|
| `benchmarks`, `benchmark_organisations` | Customer owns benchmark. Local organisation holds copied fields and optional source provenance |
| `benchmark_editions`, `edition_organisations`, `edition_segments`, `edition_segment_memberships` | Edition pins methodology and snapshots the comparison set |
| `benchmark_participants`, `benchmark_access_grants` | Link representatives and operational users to their assigned resources and actions |
| `methodology_versions`, `skill_versions`, `methodology_steps` | Preserve published definitions, ordering, dependencies and scoring rules |
| `research_runs`, `research_tasks`, `research_attempts`, `research_run_events` | Track edition runs and later assessments, provider calls and transitions |
| `research_budgets`, `research_cost_reservations` | Record limits, outstanding commitments and settled charges |
| `evidence_captures`, `research_findings`, `finding_evidence` | Connect each finding to supporting or conflicting captures |
| `benchmark_scores`, `benchmark_aggregates`, `report_versions`, `release_approvals` | Preserve calculation inputs, frozen comparisons and approved output |

Use parent keys and database constraints to keep relationships within the owning benchmark. Resolve the customer from authorised server-side records. For imports, check source read and destination write permissions together. For participant reads, use the authenticated user and explicit grant to locate the report. This accommodates a person with grants in several workspaces without changing the existing single-client helper.

### 5.3 Execution and cost control

1. A server action checks entitlement, permissions and configuration, then persists the approved run and its tasks in one transaction. Pin provider, model, search settings, skill versions and scoring inputs.
2. A scheduled, authenticated Edge Function claims a bounded batch of ready tasks with expiring leases. Only tasks whose dependencies succeeded are eligible. Recheck run state before external calls.
3. Reserve the maximum charge atomically against the remaining budget. Concurrent workers must include outstanding reservations. Pause work if the next call cannot be covered. The gateway's best-effort `ai_usage_events` support reconciliation.
4. Run approved tools with timeouts, result limits and public network checks on every redirect. Keep credentials in the existing server-side integration layer. Reject private network targets and authenticated content.
5. Persist attempt IDs, validated outputs and actual charges. Release unused funds. If a provider may have charged for a timed-out request, retain the reservation until reconciled. Use provider idempotency where supported and review uncertain outcomes before retrying.
6. Recover expired leases, cap retries and reconcile runs with zero tasks or exhausted attempts. Pause and cancellation stop new dispatch. Settle calls already in flight. Surface outstanding work, spend, stale leases and failures to operators through the existing jobs interface and [error logging](../supabase/functions/_shared/errorLog.ts).

The [23 December deployment record](./DEPLOYMENTS.md) describes a run left active after its queue emptied. Derive completion from durable task outcomes and run reconciliation independently of the last worker.

### 5.4 Evidence, scoring and delivery

Represent the evidence graph in PostgreSQL. A report score links to its dimension, question, findings and timestamped source captures. Store source URL, retrieval time, publication date when known, permitted excerpt, content hash, tool and attempt. Preserve contradictory evidence and review outcomes. This supports tracing a score back to its sources without a separate graph service.

Calculate numeric results with versioned deterministic rules. Use AI for extraction and narrative within the approved evidence. Preserve original outputs because rerunning an external model can produce different wording or findings.

Use resource-specific RLS and server checks for private data. The existing `directory_entries_own_client` policy checks the owning customer, while the UI also evaluates directory permissions. Benchmark report access needs the specific grant at the database or protected service boundary. This is a targeted requirement for new records.

Serve released reports through authenticated application routes and protected storage. The public directory generator reads live entry data and writes static assets. Keep its inputs, public search and anonymous views confined to existing public content. Report release creates a private version and audience grant. It does not trigger directory publication.

## 6. Implementation order and acceptance

| Increment | Acceptance examples |
|---|---|
| 1. Workspace and population | Copy an entry and edit the source. The copy stays stable. Direct entry works. A user managing two customers sees eligible source directories for the selected customer only. |
| 2. Editions and methodology | Publish a skill revision and change directory classifications. An earlier edition retains its original definitions and population. |
| 3. Research and budgets | Two tasks compete for the last available funds. Only the covered task starts. Worker restart, zero eligible tasks and uncertain provider charges all reach visible, recoverable outcomes. |
| 4. Evidence and review | Follow a score to a dated source. Missing evidence follows the configured rule. Changing a reviewed result requires new approval. |
| 5. Reports and participation | A later report leaves edition totals unchanged. Small or revealing segments are suppressed. Revoking one report grant leaves the same user's other authorised resources available. |
| 6. Release verification | Test direct database, API and download access with separate users, customers and anonymous sessions. Generate a public directory and verify private test values are absent from HTML, search data and assets. |

Extend [gateway tests](../supabase/functions/_shared/ai/gateway_test.ts), [research validation tests](../supabase/functions/_shared/entryResearch_test.ts) and [job UI tests](../src/components/jobs/jobGate.test.js). Add database policy, worker concurrency and end-to-end release tests. Use the existing [migration](./DATABASE_MIGRATIONS.md) and [deployment](./DEPLOY.md) processes when implementation begins.

## 7. Decisions to settle during implementation planning

- What minimum cohort size and suppression rules should the first edition use?
- How long should source excerpts, evidence and released reports be retained?
- Who can approve a budget increase, and can an operator approve their own research for release?

These choices affect configuration and acceptance tests. The first release retains human approval, customer-funded research and confidential individual reporting.
