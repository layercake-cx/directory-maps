import { useEffect, useMemo, useState } from "react";
import { fetchDirectoryEvents } from "../lib/directoryEngagement.js";
import { supabase } from "../lib/supabase";
import { deriveDirectoryMetrics, getStartDate } from "../lib/engagementAnalytics";

/**
 * Directory-scoped mirror of useMapEngagement.js. RLS on map_engagement_events already lets a
 * real client contact (owner/manager, or one with a contact_directory_permissions grant) query
 * their own directory's rows directly — confirmed before building this, unlike admin_events which
 * has no client-scoped policy at all.
 * @param {string|undefined} directoryId
 * @param {number} days
 */
export function useDirectoryEngagement(directoryId, days) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!directoryId) {
      setEvents([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      try {
        setLoading(true);
        setError("");
        const data = await fetchDirectoryEvents(supabase, directoryId, getStartDate(days), signal);
        if (!signal.aborted) setEvents(data);
      } catch (e) {
        if (!signal.aborted) {
          setError(e?.message ?? String(e));
          setEvents([]);
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    })();

    return () => {
      controller.abort();
    };
  }, [directoryId, days]);

  const metrics = useMemo(() => deriveDirectoryMetrics(events, days), [events, days]);

  return { events, metrics, loading, error };
}
