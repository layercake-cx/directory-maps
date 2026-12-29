import { resolveFeatureFlag } from "./featureFlags.ts";

Deno.test("Edge access uses only the target organisation and flag, never a staff bypass", async () => {
  const calls: string[] = [];
  const db = {
    from(table: string) { calls.push(table); return this; },
    select() { return this; },
    eq(key: string, value: string) { calls.push(key + "=" + value); return this; },
    maybeSingle() { return { data: { enabled: true }, error: null }; },
  };
  if (!await resolveFeatureFlag(db as never, "demo", "directories") ||
      calls.join(",") !== "effective_beta_access,client_id=demo,flag_key=directories") throw new Error("Wrong scope");
});
