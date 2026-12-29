import test from "node:test";
import assert from "node:assert/strict";
import { directoryPeriod, fetchDirectoryEvents } from "./directoryEngagement.js";
import { deriveDirectoryMetrics, getStartDate } from "./engagementAnalytics.js";

// Compliance runs before npm dependencies are installed.
function mockClient(readPage) {
  return {
    from(table) {
      assert.equal(table, "map_engagement_events");
      const order = [];
      return {
        select() { return this; },
        eq(key, value) { assert.deepEqual([key, value], ["directory_id", "dir"]); return this; },
        gte(key, value) { assert.equal(key, "occurred_at"); this.start = value; return this; },
        order(key) { order.push(key); return this; },
        range(from, to) { this.from = from; this.to = to; return this; },
        abortSignal(signal) {
          assert.equal(signal.aborted, false);
          assert.deepEqual(order, ["occurred_at", "id"]);
          return readPage(this);
        },
      };
    },
  };
}

test("a busy first two days cannot hide the last 28 days", async () => {
  const start = getStartDate(30);
  const rows = Array.from({ length: 1028 }, (_, i) => ({
    occurred_at: getStartDate(i < 1000 ? 30 - Math.floor(i / 500) : 1028 - i).toISOString(),
    event_type: "directory_view", client_session_id: "one",
  }));
  const client = mockClient(({ from, to, start: since }) => {
    assert.equal(since, start.toISOString());
    assert.equal(to, from + 999);
    return { data: rows.slice(from, from + 500) };
  });
  const events = await fetchDirectoryEvents(client, "dir", start, new AbortController().signal);
  assert.deepEqual(events, rows);
  const { series: daily } = deriveDirectoryMetrics(events, 30);
  assert.deepEqual(daily.map(d => d.events), [500, 500, ...Array(28).fill(1)]);
  assert.ok(daily.every(d => d.sessions === 1));
});

test("a failed later page rejects the entire result", async () => {
  let calls = 0;
  const client = mockClient(() => ++calls === 1 ? { data: [{}] }
    : { error: new Error("page failed") });
  await assert.rejects(fetchDirectoryEvents(client, "dir", new Date(), new AbortController().signal),
    { message: "page failed" });
});

test("rolling periods include today across month ends and leap years", () => {
  for (const days of [7, 14, 28, 30]) assert.equal(directoryPeriod(String(days)).days, days);
  for (const invalid of [null, "99999", "bad"]) assert.equal(directoryPeriod(invalid).days, 30);
  assert.equal(directoryPeriod("3m", new Date(2024, 4, 31)).days, 92);
  assert.equal(directoryPeriod("6m", new Date(2025, 7, 31)).days, 184);
  assert.equal(directoryPeriod("1y", new Date(2024, 1, 29)).days, 366);
  assert.equal(directoryPeriod("1y", new Date(2026, 11, 29)).days, 365);
});

test("long periods count a session once per calendar month and keep empty months", () => {
  const entries = [1, 1, 60].map(days => ({
    occurred_at: getStartDate(days).toISOString(), event_type: "listing_view", client_session_id: "one",
  }));
  const { monthly, series, summary } = deriveDirectoryMetrics(entries, 365);
  assert.equal(monthly, true);
  assert.equal(summary.listingViews, 3);
  assert.equal(series.at(-1).events, 2);
  assert.equal(series.reduce((sum, point) => sum + point.sessions, 0), 2);
  assert.equal(series[0].events, 0);
  assert.equal(deriveDirectoryMetrics([], 92).series.length, 92);
});
