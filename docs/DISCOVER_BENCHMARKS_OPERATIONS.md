# Benchmark delivery operations

Use synthetic organisations until the owner sets evidence retention and production release rules. Never paste private findings or provider keys into support logs.

## Containment and recovery

1. For a single assessment, pause dispatch from its edition. For customer-wide containment disable Benchmarks in Customer details. This also blocks report access and manager controls. A worker checks the switch before dispatch. Already dispatched requests can incur charges. Inspect pending work before re-enabling.
2. Verify outstanding attempts against provider receipts. An expired reservation before dispatch returns its hold. A dispatched attempt with uncertain cost keeps the hold. Record the final amount and receipt reference once. Use zero only with confirmation. Check settled plus held against the approved cap. Resume only after reviewing queued work and route availability. Cancellation drains outstanding work.
3. For a mistaken recipient revoke that grant. Archive the version to withdraw it from all recipients. Check the protected grant record and review events by run, actor, target and time. Operational access requires a current reviewer assignment and a recorded inspection purpose. Do not rely on a public listing claim.
4. For a provider or rate mismatch stop the later assessment. Review the original configuration. Do not substitute a different model. Compare the parent report ID, frozen cohort and approved output before and after recovery.

## Verification record

Run `supabase/tests/benchmark_fixture.psql` only in an empty disposable PostgreSQL database. Local fixtures also run under PGlite. All fixture data rolls back.

| Local check | Expected and observed |
|---|---|
| Authenticated direct read and grant write | Denied |
| Unassigned manager, unrelated recipient and guessed new report | Private retrieval denied |
| Same recipient in A and B | Both listed, cross-customer request denied, revoking A leaves B available |
| Author approval, unapproved access, expired grant | Blocked |
| Later assessment | Switch off stops dispatch and releases the hold. Re-enable and resume, settle three synthetic pence, approve and open a score of 75. Original report inputs and output unchanged |
| Archive | Version retained with archive timestamp and access withdrawn |
| Worker regression | Pause, replay, timed-out dispatch, delayed receipt, cancellation and exhausted retries exercised in benchmark_execution.sql |

## Remaining production checks

Exercise the signed-in staging workflow with separate test accounts. Run concurrent worker claims against independent database sessions. Generate a synthetic public site and inspect live search, metadata and assets for both private markers. Verify monitoring delivery for old queue items, expired leases, unreconciled holds, cap overruns, denied attempts and unusual download activity. These alerts are not provisioned by Phase 5.

Grant expiry governs access only. Evidence and report records are retained. Define capture, excerpt, report and audit retention periods (D2), then implement and test expiry and reproducibility before live evidence collection. Confirm aggregate policy (D1) and independent approval rules (D3) before production release.
