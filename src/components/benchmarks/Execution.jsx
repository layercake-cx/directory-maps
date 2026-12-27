import { Review } from "./Review.jsx";
import React, { useEffect, useState, useRef } from "react";
import { supabase } from "../../lib/supabase.js";
import {
  Button,
  Callout,
  Checkbox,
  DataTable,
  Field,
  FieldGrid,
  Section,
  Select,
  StatGrid,
  StatTile,
  TextInput,
  Toolbar,
  useConfirm,
} from "../ui/index.js";

const money = (p) => "£" + (Number(p) / 100).toFixed(2);
const states = {
  running: "Running",
  budget: "Budget paused",
  paused: "Paused",
  reconcile: "Receipt review",
  review: "Ready for review",
  failed: "Needs attention",
  cancelling: "Cancelling",
  cancelled: "Cancelled",
};
const terminal = ["review", "failed", "cancelled"];
const routeName = (r) => r.provider + " · " + r.model;
const pence = (value) =>
  /^\d+(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : null;

function Pricing({ routes, save, busy }) {
  const [rate, setRate] = useState({});
  const [checked, setChecked] = useState(false);
  const route = routes.find((r) => r.id === rate.model);
  const change = (patch) => {
    setChecked(false);
    setRate({ ...rate, ...patch });
  };
  return (
    <Section
      title="Verify customer pricing"
      description="Staff only. Use contractual GBP upper bounds including exchange rates and fees. Prices expire after 30 days."
    >
      <Field label="Rate card model">
        <Select
          value={rate.model || ""}
          onChange={(e) => {
            setRate({ model: e.target.value });
            setChecked(false);
          }}
        >
          <option value="">Choose a connected model</option>
          {routes.map((r) => (
            <option value={r.id} key={r.id}>
              {routeName(r)}
            </option>
          ))}
        </Select>
      </Field>
      {route && (
        <>
          <FieldGrid>
            {[
              ["input", "Input pence per million tokens"],
              ["output", "Output pence per million tokens"],
              ["context", "Maximum billable input tokens including search"],
              ...(route.provider === "anthropic"
                ? [["searchCost", "Pence per hosted search (optional)"]]
                : []),
            ].map(([key, label]) => (
              <Field
                key={key}
                label={label}
                hint={
                  route[key === "searchCost" ? "search" : key]
                    ? "Current: " + route[key === "searchCost" ? "search" : key]
                    : undefined
                }
              >
                <TextInput
                  type="number"
                  min="1"
                  value={rate[key] ?? ""}
                  onChange={(e) => change({ [key]: e.target.value || null })}
                />
              </Field>
            ))}
          </FieldGrid>
          <Checkbox
            label="I verified these ceilings against the customer's provider terms."
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <Button
            disabled={
              !checked || !rate.input || !rate.output || !rate.context || busy
            }
            onClick={() => {
              setChecked(false);
              save("rate", rate);
            }}
          >
            Save verified rates
          </Button>
        </>
      )}
    </Section>
  );
}

function Reconcile({ issue, save, busy }) {
  const [value, setValue] = useState("");
  const [ref, setRef] = useState("");
  return (
    <Section
      title={"Check attempt " + issue.id}
      description={
        "Held: " +
        money(issue.reserved) +
        ". Confirm the final charge with the provider. A confirmed zero can permit a retry."
      }
    >
      <FieldGrid>
        <Field label="Final charge (£)">
          <TextInput value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <Field label="Provider receipt reference">
          <TextInput
            value={ref}
            maxLength={100}
            onChange={(e) => setRef(e.target.value)}
          />
        </Field>
      </FieldGrid>
      <Button
        disabled={busy || pence(value) === null || !ref.trim()}
        onClick={() =>
          save("reconcile", {
            attempt: issue.id,
            amount: pence(value),
            reference: ref.trim(),
          })
        }
      >
        Record final charge
      </Button>
    </Section>
  );
}

export default function Execution({
  archived,
  client,
  edition,
  preview,
  dirty,
  log,
  onFrozen,
  owner,
}) {
  const confirm = useConfirm();
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState("");
  const [search, setSearch] = useState("");
  const [quote, setQuote] = useState(null);
  const [limit, setLimit] = useState("");
  const [increase, setIncrease] = useState("");
  const seq = useRef(0);
  const run = status?.run;
  const routes = status?.routes || [];
  const live = run && !terminal.includes(run.state);
  async function call(action, params = {}) {
    const { data, error } = await supabase.rpc("benchmark_execution", {
      p_client: client,
      p_action: action,
      p_data: { edition: edition.id, run: run?.id, ...params },
    });
    if (error) throw error;
    return data;
  }
  async function refresh() {
    const id = ++seq.current;
    try {
      const data = await call("status");
      if (id === seq.current) {
        setStatus(data);
        onFrozen(!!data.run);
      }
    } catch (e) {
      if (id === seq.current) setError(e.message);
    }
  }
  useEffect(() => {
    refresh();
    return () => {
      seq.current++;
    };
  }, [client, edition.id]);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, [live, run?.id]);
  useEffect(() => {
    setQuote(null);
  }, [preview, model, search, dirty]);
  async function save(action, data = {}) {
    const prompt = {
      start: "Freeze this edition and start paid research?",
      increase: "Approve a higher spending cap?",
      cancel: "Cancel remaining tasks?",
      reconcile: "Settle this provider charge?",
    }[action];
    if (
      prompt &&
      !(await confirm({
        title: prompt,
        body:
          action === "start"
            ? "This uses the customer's connected accounts, up to " +
              money(data.amount) +
              ". Each edition can run once."
            : action === "cancel"
              ? "Calls already in flight will still be settled."
              : money(data.amount),
        confirmLabel: "Confirm",
      }))
    )
      return;
    setBusy(true);
    setError("");
    try {
      const result = await call(action, data);
      if (action === "quote") {
        setQuote(result);
        setLimit((result.maximum / 100).toFixed(2));
      } else {
        log("execution_" + action, {
          edition_id: edition.id,
          run_id: result.id || run?.id,
          amount_pence: data.amount,
        });
        setQuote(null);
        setIncrease("");
        await refresh();
      }
    } catch (e) {
      setError(e.message);
      setQuote(null);
    } finally {
      setBusy(false);
    }
  }
  const pick = (label, value, set, options) => (
    <Field label={label}>
      <Select
        value={value}
        disabled={busy}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">Choose when required</option>
        {options.map((r) => (
          <option
            value={r.id}
            key={r.id}
            disabled={!r.maximum || (set === setSearch && !r.search)}
          >
            {routeName(r)} ·{" "}
            {r.maximum && (set !== setSearch || r.search)
              ? money(r.maximum + (set === setSearch ? r.search : 0)) + " max"
              : "rate required"}
          </option>
        ))}
      </Select>
    </Field>
  );
  return (
    <>
      {error && <Callout tone="danger">{error}</Callout>}
      {run ? (
        <Section
          title={"Research · " + states[run.state]}
          description={`Frozen revision ${run.revision} · ${run.population} organisations · methodology v${run.version}. Updates every 10 seconds while active. In-flight charges settle even after pausing.`}
        >
          <StatGrid>
            <StatTile label="Approved" value={money(run.cap)} />
            <StatTile label="Settled" value={money(run.spent)} />
            <StatTile label="Reserved" value={money(run.held)} />
            <StatTile
              label="Available"
              value={money(Math.max(0, run.cap - run.spent - run.held))}
            />
          </StatGrid>
          <p>
            {Object.entries(status.counts || {})
              .map(([state, count]) => state + " " + count)
              .join(" · ")}
          </p>
          {run.state === "budget" && (
            <Callout>
              Available funds cannot cover the next attempt. Increase the cap
              and resume.
            </Callout>
          )}
          {run.state === "paused" && (
            <Callout>
              Check the approved model connection and rates before resuming.
            </Callout>
          )}
          {run.state === "reconcile" && (
            <Callout>
              Check outstanding charges and the spending cap before resuming.
            </Callout>
          )}
          <Toolbar>
            {live && run.state !== "cancelling" && (
              <>
                <Button
                  disabled={busy}
                  onClick={() =>
                    save(run.state === "running" ? "pause" : "resume")
                  }
                >
                  {run.state === "running" ? "Pause" : "Resume"}
                </Button>
                <Button
                  disabled={busy}
                  variant="danger"
                  onClick={() => save("cancel")}
                >
                  Cancel run
                </Button>
              </>
            )}
            <Button disabled={busy} onClick={refresh}>
              Refresh status
            </Button>
          </Toolbar>
          {live && (status.staff || owner) && (
            <FieldGrid>
              <Field label="New total cap (£)">
                <TextInput
                  value={increase}
                  onChange={(e) => setIncrease(e.target.value)}
                />
              </Field>
              <Button
                disabled={busy || pence(increase) <= run.cap}
                onClick={() =>
                  save("increase", {
                    amount: pence(increase),
                    previous: run.cap,
                  })
                }
              >
                Increase cap
              </Button>
            </FieldGrid>
          )}
          {status.issues.map((i) =>
            i.state === "uncertain" && status.staff ? (
              <Reconcile key={i.id} issue={i} save={save} busy={busy} />
            ) : (
              <Callout key={i.id}>
                Step {i.position} · {i.reason}
              </Callout>
            ),
          )}
        </Section>
      ) : preview && !dirty && status ? (
        <Section
          title="Plan research"
          description="GBP · One provider call per step and organisation, up to 1,024 output tokens. Hosted search steps use the selected Anthropic model for both search and analysis."
        >
          {!routes.length ? (
            <Callout>
              Connect a customer AI account in Integrations and verify rates
              before starting.
            </Callout>
          ) : (
            <>
              <FieldGrid>
                {pick(
                  "Model for steps without search",
                  model,
                  setModel,
                  routes,
                )}
                {pick(
                  "Hosted search and model",
                  search,
                  setSearch,
                  routes.filter((r) => r.provider === "anthropic"),
                )}
              </FieldGrid>
              <Button
                loading={busy}
                onClick={() => save("quote", { preview, model, search })}
              >
                Calculate maximum
              </Button>
              {quote && (
                <>
                  <DataTable
                    rows={quote.steps.map((s, i) => ({ ...s, id: i + 1 }))}
                    columns={[
                      { key: "id", label: "Step" },
                      { key: "model", label: "Model" },
                      {
                        key: "search",
                        label: "Search",
                        render: (r) => (r.search ? "Once" : "—"),
                      },
                      {
                        key: "timeout",
                        label: "Seconds",
                        render: (r) => Math.min(60, r.timeout),
                      },
                      { key: "retries", label: "Retries" },
                      {
                        key: "maximum",
                        label: "Per attempt",
                        render: (r) => money(r.maximum),
                      },
                    ]}
                  />
                  <Callout>
                    Maximum including retries for {preview.members.length}{" "}
                    organisations: {money(quote.maximum)}. A lower cap pauses
                    dispatch when the remaining funds cannot cover the next
                    attempt.
                  </Callout>
                  <Field label="Approved spending cap (£)">
                    <TextInput
                      value={limit}
                      onChange={(e) => setLimit(e.target.value)}
                    />
                  </Field>
                  <Button
                    disabled={busy || !pence(limit) || pence(limit) > 100000000}
                    variant="primary"
                    onClick={() =>
                      save("start", {
                        preview,
                        model,
                        search,
                        amount: pence(limit),
                        fingerprint: quote.fingerprint,
                      })
                    }
                  >
                    Approve and start
                  </Button>
                </>
              )}
            </>
          )}
        </Section>
      ) : null}
      {run && ["review", "failed"].includes(run.state) && (
        <Review
          archived={archived}
          key={run.id}
          client={client}
          run={run.id}
          log={log}
          manage
        />
      )}
      {!archived && status?.staff && routes.length > 0 && (!run || live) && (
        <Pricing routes={routes} save={save} busy={busy} />
      )}
    </>
  );
}
