import type { createServiceClient } from "./supabase.ts";

/**
 * Resolves a feature flag for a client from a service-role Edge Function
 * context (no authenticated user session, so the client-side
 * get_my_feature_flags() RPC's internal-staff bypass does not apply here —
 * callers that need staff-preview behaviour must replicate that separately).
 * Precedence: customer override, plan choice, platform default.
 */
export async function resolveFeatureFlag(
  db: ReturnType<typeof createServiceClient>,
  clientId: string,
  flagKey: string,
): Promise<boolean> {
  const { data, error } = await db
    .from("effective_beta_access")
    .select("enabled")
    .eq("client_id", clientId)
    .eq("flag_key", flagKey)
    .maybeSingle();
  if (error) throw new Error("Could not check beta access.");
  return data?.enabled === true;
}
