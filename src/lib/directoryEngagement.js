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
