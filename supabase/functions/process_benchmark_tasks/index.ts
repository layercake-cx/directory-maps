import { createServiceClient } from "../_shared/supabase.ts";
import { generateBenchmark } from "../_shared/ai/gateway.ts";
import { execute, type Job } from "./research.ts";

Deno.serve(async (req) => {
  const token = req.headers.get("x-dispatch-ticket");
  if (req.method !== "POST" || !token || !/^[a-f0-9-]{36}$/.test(token)) {
    return new Response(null, { status: 403 });
  }
  const db = createServiceClient();
  async function command(op: string, data: unknown) {
    const r = await db.rpc("benchmark_worker", { op, data });
    if (r.error) throw r.error;
    return r.data;
  }
  try {
    const job = await command("claim", { token }) as Job | null;
    if (job) {
      const receipt = await execute(
        job,
        () => command("dispatch", { attempt: job.attempt }),
        (request) =>
          generateBenchmark(
            {
              db,
              clientId: job.client,
              product: "directory_maps",
              productInstanceId: job.run,
              feature: "benchmark_research",
              batchJobId: job.task,
              capability: "STANDARD_MODEL",
            },
            request,
            job.spec.route,
          ),
      );
      if (receipt) {
        await command("settle", { attempt: job.attempt, ...receipt });
      }
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    if ((error as { code?: string }).code === "42501") {
      return new Response(null, { status: 403 });
    }
    console.error("Benchmark dispatch failed. Check lease reconciliation.");
    return new Response(null, { status: 500 });
  }
});
