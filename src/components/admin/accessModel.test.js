import test from "node:test";
import assert from "node:assert/strict";
import { display, effective, inheritors, limitValid, planValue } from "./accessModel.js";

const cap = { id: "maps", entitlement_type: "volume", default_limit_value: 3 };
const toggle = { id: "claims", entitlement_type: "boolean", default_bool_value: false };
const basic = { key: "standard" };
const founder = { is_founder_tier: true };

test("inheritance, explicit unlimited and zero are distinct", () => {
  assert.equal(planValue(cap, basic), 3);
  assert.equal(planValue(cap, basic, { limit_value: null }), null);
  assert.equal(effective(cap, 3), 3);
  assert.equal(effective(cap, 3, { limit_value: null }), null);
  assert.equal(effective(cap, 3, { limit_value: 0 }), 0);
  assert.deepEqual([undefined, null, 0, false].map(display), ["Inherit", "Unlimited", "0", "Off"]);
});

test("Founder is protected while exceptions and emergency stops still win", () => {
  assert.equal(planValue(toggle, founder, { bool_value: false }), true);
  assert.equal(planValue(cap, founder, { limit_value: 2 }), null);
  assert.equal(effective(toggle, true, { bool_value: false }), false);
  assert.equal(effective({ ...toggle, kill_switch_enabled: true }, true, { bool_value: true }), false);
  assert.equal(effective({ ...cap, kill_switch_enabled: true }, null), 0);
});

test("impact includes archived customers but excludes other plans and matching exceptions", () => {
  const clients = [{ id: "a", plan_key: "standard" }, { id: "b", plan_key: "standard", is_active: false }, { id: "c", plan_key: "premium" }];
  const rows = [{ client_id: "a", feature_id: "maps", limit_value: null }, { client_id: "b", feature_id: "claims", bool_value: false }];
  assert.deepEqual(inheritors(clients, rows, basic, cap), [clients[1]]);
  assert.deepEqual(inheritors(clients, rows, basic, toggle), [clients[0]]);
});

test("a blank, decimal or out-of-range limit cannot become a grant", () => {
  for (const v of ["", " ", "-1", "0.1", "1e3", "2147483648"]) assert.equal(limitValid(v), false);
  for (const v of ["0", "500", "2147483647"]) assert.equal(limitValid(v), true);
});
