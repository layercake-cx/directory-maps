const normal = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();
function domain(value) {
  if (!value) return "";
  try {
    return new URL(
      value.includes("://") ? value : "https://" + value,
    ).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function duplicateIds(rows) {
  const keys = new Map(),
    duplicates = new Set();
  for (const row of rows) {
    for (const key of [
      normal(row.name) && "name:" + normal(row.name),
      domain(row.website) && "site:" + domain(row.website),
    ]) {
      if (!key) continue;
      if (keys.has(key)) {
        duplicates.add(keys.get(key));
        duplicates.add(row.id);
      } else keys.set(key, row.id);
    }
  }
  return duplicates;
}

export function analyse(rows, draft) {
  const excluded = new Set(draft.excluded);
  const included = rows.filter((row) => !excluded.has(row.id));
  const counts = draft.segments.map(() => 0);
  const members = new Map();
  let overlap = 0,
    missing = 0;
  for (const row of included) {
    const matches = [];
    let incomplete = false;
    draft.segments.forEach(({ field, value, name }, index) => {
      const values = field === "labels" ? row.labels : [row[field]];
      if (!values.some(normal)) incomplete = true;
      if (normal(value) && values.some((v) => normal(v) === normal(value))) {
        counts[index]++;
        matches.push(name);
      }
    });
    if (matches.length > 1) overlap++;
    if (incomplete) missing++;
    members.set(row.id, matches);
  }
  return {
    total: included.length,
    counts,
    members,
    overlap,
    missing,
    duplicates: duplicateIds(included),
  };
}
