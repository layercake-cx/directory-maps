// Preserve the difference between an absent row (inherit) and a null cap (unlimited).
export const labels = {
  max_maps: "Maps", data_rows: "Listing rows across maps", seats: "Team seats",
  directory_pages: "Map listing pages", custom_domain: "Map custom domains",
  claims: "Directory claims", messaging: "Messaging",
};
export const rollout = {
  directories: ["Directories & Categories", "Also controls directory site generation and directory domain attachment."],
  directory_pages: ["Map listing pages", "Generation also requires the commercial entitlement."],
  custom_domain: ["Domains", "Controls portal visibility. Map attachment requires the commercial entitlement."],
  claims: ["Claims", "The widget uses the commercial entitlement and directory settings. This flag alone does not control it."],
  integrations: ["Integrations", "Controls the portal section. Existing provider connections are separate."],
  benchmarks: ["Benchmarks", "Requires an explicit grant for this customer and the appropriate workspace permissions."],
};
export const field = f => f.entitlement_type === "boolean" ? "bool_value" : "limit_value";
export function display(value) {
  if (value === undefined) return "Inherit";
  if (value === null) return "Unlimited";
  return typeof value === "boolean" ? (value ? "On" : "Off") : value.toLocaleString("en-GB");
}
export function planValue(f, plan, row) {
  if (plan.is_founder_tier) return field(f) === "bool_value" ? true : null;
  if (field(f) === "bool_value") return row?.bool_value ?? f.default_bool_value ?? false;
  return row ? row.limit_value : f.default_limit_value;
}
export function effective(f, base, override) {
  if (f.kill_switch_enabled) return field(f) === "bool_value" ? false : 0;
  return field(f) === "bool_value" ? override?.bool_value ?? base : override ? override.limit_value : base;
}
export function limitValid(text) {
  return /^\d+$/.test(text) && Number(text) <= 2147483647;
}
export function inheritors(customers, overrides, plan, feature) {
  const exceptions = new Set(overrides.filter(o => o.feature_id === feature.id &&
    (field(feature) === "limit_value" || o.bool_value != null)).map(o => o.client_id));
  return customers.filter(c => c.plan_key === plan.key && !exceptions.has(c.id));
}
