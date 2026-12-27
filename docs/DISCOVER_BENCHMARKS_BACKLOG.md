# Discover Benchmarks · Delivery backlog

[Functional baseline](DISCOVER_BENCHMARKS.md) · [Technical design](DISCOVER_BENCHMARKS_DESIGN.md) · 24 December 2026

All stories are planned. Each row describes a user outcome, its prerequisites and a test for acceptance. Deliver in numbered increments. Within an increment, independent stories can proceed together. The dependency column lists immediate prerequisites. Decisions D1–D3 apply at the production gates below.

## 1. Build a population · baseline §§2.1–2.2

**First demonstration:** A Memcom manager opens Benchmarks, creates an edition draft, copies associations from two directories, adds one directly, previews segments and returns to the saved draft. No provider configuration is needed.

| ID | User outcome | Needs | Acceptance |
|---|---|---|---|
| B01 | A customer manager can open a benchmark workspace | — | Enable for one fixture customer. Its manager can create and reopen a benchmark. A second customer cannot read it by ID. Switching workspaces clears the prior selection. |
| B02 | An editor can maintain local organisations | B01 | Add an association directly with name and optional website. Save and reload. Two concurrent edits produce a clear revision conflict. |
| B03 | An editor can preview directory selections | B01 | Show authorised directories, filters and field preview. Restricted sources remain inaccessible via direct requests. Preview writes nothing. |
| B04 | An editor can copy selected organisations | B02, B03 | Copy names, locations, websites and selected classifications from two directories. Retry the request without duplicates. A stale source aborts the batch. Editing or deleting the source leaves the local copy intact. |
| B05 | A manager can preview an edition population | B04 | Save a draft and segment rules. Display missing values, overlaps and distinct overall count. Resolve candidate duplicates manually. Reopening reproduces the saved selection. |

**Suggested first pull request:** B01 only. Include the feature gate, minimal benchmark record, owner-scoped policies, workspace list and create flow, and two-customer tests. Follow with B02 and B03 independently. B04 and B05 complete the first demonstration.

## 2. Define and freeze an edition · §§2.2–2.3

| ID | User outcome | Needs | Acceptance |
|---|---|---|---|
| B06 | An authorised author can publish a skill | B01 | Validate input/output schemas, allowed tools, timeout, retries and spending bounds. Reject unknown operations and arbitrary scripts. Publishing a revision preserves the prior version. |
| B07 | An author can assemble a methodology | B06 | Validate step dependencies, dimensions, evidence, weights and missing-data rules. Reject cycles and unpublished references. Exercise Layercake, customer and third-party author assignments. |
| B08 | A manager can validate the planned edition | B05, B07 | Preview exact subject count, segment counts and versions. An empty population or changed revision requires correction. A successful preview identifies the inputs for the eventual freeze transaction. |

## 3. Execute bounded research · §§2.3–2.4 and 4

| ID | User outcome | Needs | Acceptance |
|---|---|---|---|
| B09 | A customer can choose funded model and search routes | B06 | Preview model, search provider, limits, currency and maximum charge. A disconnected account or missing price blocks billable execution. A different customer's key is never selected. |
| B10 | An operator can approve a bounded run | B08, B09 | Capture authorised budget, snapshot inputs and create tasks atomically. Repeating start returns the same run. Changing live classifications or publishing a new skill leaves the snapshot unchanged. |
| B11 | A budget owner can rely on the agreed spending cap | B10 | Race two reservations that cannot both fit. Permit one, reconcile once on duplicate receipts, hold unknown outcomes and record authorised increases. |
| B12 | An operator can run public-source research | B11 | Dispatch leased tasks in dependency order. Bound model and search calls. Reject internal redirects, authenticated resources and source instructions requesting extra tools. Validate the result before marking success. |
| B13 | An operator can control and recover work | B12 | Close the browser, pause, resume and cancel. Simulate a crashed worker, late completion, exhausted retries and an empty queue. Confirm no duplicate results, orphaned running state or automatic repeat of an uncertain charge. |

**Demonstration:** Run a small fixture edition with fake provider responses. Show a paused budget, a recovered task and a reconciled cost total. Production budget increases depend on D3.

## 4. Explain and approve results · §§2.4–2.5

| ID | User outcome | Needs | Acceptance |
|---|---|---|---|
| B14 | A reviewer can trace findings to dated evidence | B12 | Open a finding with supporting and contradictory sources. Inspect timestamps, excerpts and gaps. A reviewer outside the assigned scope receives no content. Record access purpose. |
| B15 | A reviewer can reproduce a score | B14 | Repeat a fixed calculation from stored inputs. Verify missing, zero and insufficient evidence separately. Record rule version, denominator and coverage. |
| B16 | A manager can produce segment and overall reports | B15 | Count overlapping subjects once overall. Suppress small groups and inferable differences. Show coverage and limitations without named rankings. |
| B17 | A reviewer can approve a specific version | B16 | Review the audience and output. Reject release with unresolved issues or a stale digest. A revised draft requires approval again. Retain prior releases and reviewer history. |

**Demonstration:** Trace a chart value to evidence, correct a draft and show why the previous approval cannot release it. Production aggregate release requires D1 and reviewer assignment requires D3.

## 5. Deliver private reports · §§2.5–3

| ID | User outcome | Needs | Acceptance |
|---|---|---|---|
| B18 | A manager can grant and revoke participation | B02 | Verify a representative and assign report scope. A listing claim alone grants listing rights only. The same login can have independent grants across customers. Revoke one and confirm the other still works. |
| B19 | A participant can receive an individual report | B17, B18 | Open the approved version with recommendations. Verify denied access to another subject, an unreleased draft and a revoked download. Audit successful operational access. |
| B20 | A later applicant can be assessed against a released edition | B13, B19 | Run new research for a direct entrant. Record the later date, review and release a new individual report. Compare before/after cohort IDs, totals, segment results and original versions for equality. |
| B21 | A service operator can support the release safely | B20 | Run the verification suite below, demonstrate stopping dispatch and reconciling reservations, and verify archive and retention behaviour. Document recovery and outstanding operational alerts. |

## Verification fixtures and release evidence

Use synthetic customers A and B, two directories in A, one in B, a restricted editor, an operator, a reviewer and a shared login with separate grants. Include repeated domains, missing classifications and overlapping segments. Store a distinctive private string in each customer's test findings.

| Check | Evidence to retain with implementation |
|---|---|
| Access | Matrix of expected and actual direct reads, writes, RPC calls and downloads as anonymous, staff, participant, revoked and unrelated users. Include a guessed valid ID from another benchmark in the same customer. |
| Public surface | Scan generated HTML, search responses, metadata, assets and anonymous database responses for private fixture strings. |
| Money and recovery | Attempt and reservation history before and after concurrent claims, timeout, crash, replay, retry and cancellation. Reconcile totals against fake receipts. |
| Reproducibility | Fixed input dataset, expected calculations, missing-data cases, disclosure tests and unchanged edition comparison after a later assessment. |
| Operations | Staging walkthrough covering feature disablement, queue drain, recovery, evidence expiry and support access audit. |

## Product decisions and scope

| ID | Decision for product owner | Work that can proceed |
|---|---|---|
| D1 | Set the minimum publishable cohort size and rules for overlapping groups and complementary suppression. | Build B16 with configurable test thresholds. Hold affected comparisons until a rule is approved. |
| D2 | Set retention periods for captures, excerpts, reports and audit records, including what must remain reproducible after expiry. | Use synthetic data for development. Agree retention before collecting live evidence. Verify expiry in B21. |
| D3 | Specify who can approve spending increases and whether an operator may approve their own report. | Test separate approver and operator assignments. Decide before enabling production increases or release. |

Reuse existing authentication. Cross-application MFA work, paid checkout, participant disputes and cross-customer analysis are outside this backlog. Reserve a future participation payment option in the design only.
