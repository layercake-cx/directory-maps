import test from "node:test";
import assert from "node:assert/strict";
import { fetchDirectoryEvents } from "./directoryEngagement.js";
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
  const { daily } = deriveDirectoryMetrics(events, 30);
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
