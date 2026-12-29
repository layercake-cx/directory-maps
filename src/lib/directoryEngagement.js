// A single Supabase response can contain only the oldest days of a busy directory.
export async function fetchDirectoryEvents(client, directoryId, startDate, signal) {
  const events = [];
  const pageSize = 1000;
  while (!signal.aborted) {
    const { data, error } = await client
      .from("map_engagement_events")
      .select("occurred_at, event_type, listing_id, meta, client_session_id")
      .eq("directory_id", directoryId)
      .gte("occurred_at", startDate.toISOString())
      .order("occurred_at")
      .order("id")
      .range(events.length, events.length + pageSize - 1)
      .abortSignal(signal);

    if (error) throw error;
    if (!data.length) break;
    // The server may enforce a smaller page size than requested.
    events.push(...data);
  }
  return events;
}

export const DIRECTORY_PERIODS = [
  { value: "7", label: "Last 7 days" },
  { value: "14", label: "Last 14 days" },
  { value: "28", label: "Last 28 days" },
  { value: "30", label: "Last 30 days" },
  { value: "3m", label: "Last 3 months", months: 3 },
  { value: "6m", label: "Last 6 months", months: 6 },
  { value: "1y", label: "Last year", months: 12 },
];

export function directoryPeriod(raw, today = new Date()) {
  const period = DIRECTORY_PERIODS.find(option => option.value === raw)
    ?? DIRECTORY_PERIODS.find(option => option.value === "30");
  if (!period.months) return { ...period, days: Number(period.value) };

  // Exclude the anniversary and include today. Clamp shorter months and
  // compare calendar dates in UTC so daylight saving cannot shift the count.
  const year = today.getFullYear();
  const month = today.getMonth() - period.months;
  const day = today.getDate();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const anniversary = Date.UTC(year, month, Math.min(day, lastDay));
  const days = (Date.UTC(year, today.getMonth(), day) - anniversary) / 86400000;
  return { ...period, days };
}
