import test from "node:test";
import assert from "node:assert/strict";
import { accessError, readUsage, usageLabel } from "./accessUsage.js";

function fixture(pending, failed = "") {
  return {
    rpc(name, args) {
      assert.equal(name, "admin_pending_invites");
      assert.deepEqual(args, { p_client_id: "org" });
      return pending;
    },
    from(table) {
      assert.ok(["maps", "contacts", "listings"].includes(table));
      return { select: () => ({ eq: (key, id) => {
        assert.equal(id, "org");
        assert.equal(key, table === "listings" ? "maps.client_id" : "client_id");
        return table === failed ? { error: { message: "" } } : { count: 4 };
      } }) };
    },
  };
}

test("bodyless 403 preserves successful counts and provides a visible error for required data", async () => {
  const counts = await readUsage(fixture({ error: { message: "" } }, "listings"), "org");
  assert.deepEqual(counts, { max_maps: 4, seats: 4, pending: null, data_rows: null });
  assert.match(usageLabel(counts, "seats"), /4 · pending unavailable/);
  assert.equal(usageLabel(counts, "data_rows"), "Unavailable");
  assert.match(accessError({ message: "" }), /retry/i);
});

test("a failed pending request is distinct from zero and a positive pending count", async () => {
  for (const [response, expected] of [[{ data: 0 }, "4"], [{ data: 2 }, "4 + 2 pending"], [null, "4 · pending unavailable"]]) {
    const counts = await readUsage(fixture(response ?? Promise.reject(new Error("network"))), "org");
    assert.equal(usageLabel(counts, "seats"), expected);
  }
  assert.equal(usageLabel(null, "seats"), "Loading…");
});
