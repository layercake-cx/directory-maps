import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { fetchDirectoryEvents } from "./directoryEngagement.js";
import { deriveDirectoryMetrics, getStartDate } from "./engagementAnalytics.js";

function mockClient(fetch) {
  return createClient("https://example.invalid", "test", { global: { fetch } });
}

test("a busy first two days cannot hide the last 28 days", async () => {
  const start = getStartDate(30);
  const rows = Array.from({ length: 1028 }, (_, i) => ({
    occurred_at: getStartDate(i < 1000 ? 30 - Math.floor(i / 500) : 1028 - i).toISOString(),
    event_type: "directory_view", client_session_id: "one",
  }));
  const client = mockClient(url => {
    const q = new URL(url).searchParams;
    assert.equal(q.get("directory_id"), "eq.dir");
    assert.equal(q.get("occurred_at"), "gte." + start.toISOString());
    assert.equal(q.get("order"), "occurred_at.asc,id.asc");
    const offset = Number(q.get("offset"));
    return Response.json(rows.slice(offset, offset + Math.min(500, Number(q.get("limit")))));
  });
  const events = await fetchDirectoryEvents(client, "dir", start, new AbortController().signal);
  assert.deepEqual(events, rows);
  const { daily } = deriveDirectoryMetrics(events, 30);
  assert.deepEqual(daily.map(d => d.events), [500, 500, ...Array(28).fill(1)]);
  assert.ok(daily.every(d => d.sessions === 1));
});

test("a failed later page rejects the entire result", async () => {
  let calls = 0;
  const client = mockClient(() => ++calls === 1 ? Response.json([{}])
    : Response.json({ message: "page failed" }, { status: 400 }));
  await assert.rejects(fetchDirectoryEvents(client, "dir", new Date(), new AbortController().signal),
    { message: "page failed" });
});
