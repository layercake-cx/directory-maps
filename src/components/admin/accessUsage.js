// Each count is optional. A failed HEAD request may have an empty response body.
export async function readUsage(db, id) {
  const opts = { head: true, count: "exact" };
  const total = table => db.from(table).select("id", opts).eq("client_id", id);
  const requests = {
    max_maps: total("maps"),
    seats: total("contacts"),
    pending: db.rpc("admin_pending_invites", { p_client_id: id }),
    data_rows: db.from("listings").select("id,maps!inner(client_id)", opts).eq("maps.client_id", id),
  };
  return Object.fromEntries(await Promise.all(Object.entries(requests).map(async ([key, request]) => {
    try {
      const { data, count, error } = await request;
      const value = key === "pending" ? data : count;
      return [key, !error && Number.isSafeInteger(value) && value >= 0 ? value : null];
    } catch {
      return [key, null];
    }
  })));
}

export function usageLabel(used, key) {
  if (!["max_maps", "seats", "data_rows"].includes(key)) return "—";
  if (!used) return "Loading…";
  const label = used[key] == null ? "Unavailable" : used[key].toLocaleString("en-GB");
  if (key !== "seats" || used.pending === 0) return label;
  return label + (used.pending == null ? " · pending unavailable" : " + " + used.pending + " pending");
}

export function accessError(error) {
  return error?.message?.trim() || "Could not load plan settings. Please retry.";
}
