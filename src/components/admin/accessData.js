import { supabase } from "../../lib/supabase";
import { fetchClientEntitlements } from "../../lib/entitlements.js";
import { field, inheritors } from "./accessModel.js";

async function rows(query) {
  const { data, error, count } = await query;
  if (error) throw error;
  if (count != null && data.length !== count) throw new Error("Incomplete access list. No changes can be made.");
  return data;
}
const list = (table, columns) => supabase.from(table).select(columns, { count: "exact" });

export async function usage(id) {
  const count = async query => {
    const { count, error } = await query;
    if (error) throw error;
    if (count == null) throw new Error("Usage unavailable. Refresh to retry.");
    return count;
  };
  const opts = { head: true, count: "exact" };
  const total = table => supabase.from(table).select("id", opts).eq("client_id", id);
  const [max_maps, seats, pending, data_rows] = await Promise.all([
    count(total("maps")), count(total("contacts")),
    count(total("invitations").is("accepted_at", null).gt("expires_at", new Date().toISOString())),
    count(supabase.from("listings").select("id,maps!inner(client_id)", opts).eq("maps.client_id", id)),
  ]);
  return { max_maps, seats, pending, data_rows };
}

export async function loadAccess(id) {
  const scope = query => id ? query.eq("client_id", id) : query;
  const customers = list("clients", "id,name,plan_key,is_active");
  const [plans, features, defaults, clients, overrides, flags, grants, beta, resolved, used] = await Promise.all([
    rows(list("plans", "key,name,is_founder_tier").order("sort_order")),
    rows(list("features", "id,key,name,product_key,entitlement_type,kill_switch_enabled,default_bool_value,default_limit_value").order("key")),
    rows(list("plan_features", "id,plan_key,feature_id,bool_value,limit_value,updated_at")),
    rows((id ? customers.eq("id", id) : customers).order("name")),
    rows(scope(list("client_overrides", "id,client_id,feature_id,bool_value,limit_value,updated_at"))),
    rows(list("feature_flags", "key,default_enabled").order("key")),
    rows(scope(list("feature_flag_overrides", "id,client_id,flag_key,enabled,updated_at"))),
    rows(list("plan_beta_access", "id,plan_key,flag_key,enabled,updated_at")),
    id && fetchClientEntitlements(id), id && usage(id),
  ]);
  if (!plans.length || !features.length || !flags.length || !defaults.length ||
    (id && (!plans.some(p => p.key === clients[0]?.plan_key) || features.some(f => !resolved[f.key])))) {
    throw new Error("Access settings are incomplete. Refresh before editing.");
  }
  return { plans, features, defaults, clients, overrides, flags, grants, beta, resolved, used };
}

export function affected(data, plan, feature) {
  return inheritors(data.clients, data.overrides, plan, feature);
}

// Review again if the assignment, exceptions or defaults changed while the dialog was open.
export async function saveAccess(id, data, edit, value) {
  const { feature, plan, flag, row } = edit;
  const fresh = await loadAccess(id);
  const fingerprint = d => JSON.stringify(["clients", "features", "flags", "plans", "grants", "beta", "defaults", "overrides"]
    .map(k => (d[k] || []).map(r => JSON.stringify(r)).sort()));
  if (fingerprint(fresh) !== fingerprint(data)) throw new Error("Settings changed. Cancel and refresh before saving.");
  let query;
  if (!feature && !flag) {
    query = supabase.from("clients").update({ plan_key: value }).eq("id", id).eq("plan_key", data.clients[0].plan_key);
  } else {
    const table = flag ? (plan ? "plan_beta_access" : "feature_flag_overrides") : plan ? "plan_features" : "client_overrides";
    const key = {
      ...(plan ? { plan_key: plan.key } : { client_id: id }),
      ...(flag ? { flag_key: flag.key } : { feature_id: feature.id }),
    };
    const patch = { [flag ? "enabled" : field(feature)]: value, updated_at: new Date().toISOString() };
    if (row) {
      const change = value === undefined ? supabase.from(table).delete() : supabase.from(table).update(patch);
      query = change.match(key).eq("id", row.id).eq("updated_at", row.updated_at);
    } else {
      query = supabase.from(table).insert({ ...key, ...patch });
    }
  }
  const { error } = await query.select("id").single();
  if (error) throw error;
}
