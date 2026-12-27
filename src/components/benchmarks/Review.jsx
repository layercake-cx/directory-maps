import { recordAdminEvent } from "../../lib/adminEvents.js";
import { Delivery } from "./Delivery.jsx";
import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import {
  Button,
  Callout,
  DataTable,
  Dialog,
  Field,
  FieldGrid,
  Pill,
  Section,
  Select,
  SettingRow,
  StatGrid,
  StatTile,
  Switch,
  TextInput,
  Textarea,
  Toolbar,
  useConfirm,
  useUnsavedGuard,
} from "../ui/index.js";

async function request(client, action, data = {}) {
  const { data: result, error } = await supabase.rpc(
    action === "inbox" ? "benchmark_workspace" : "benchmark_review",
    {
      p_client: client,
      p_action: action,
      p_data: data,
    },
  );
  if (error) throw error;
  return result;
}
const date = (value) =>
  value ? new Date(value).toLocaleString("en-GB") : "Date unavailable";
const score = (value) =>
  value == null ? "Insufficient evidence" : Number(value).toFixed(2);
const purposes = [
  "Evidence verification",
  "Quality assurance",
  "Correction review",
];

function Decision({ archived, task, save, busy, close, error }) {
  const old = task.decision;
  const sources = task.result?.sources || [];
  const [form, set] = useState({
    disposition: old?.disposition || "unresolved",
    score: old?.score ?? "",
    confidence: old?.confidence || "unknown",
    rationale: old?.rationale || "",
    links: old?.links || sources.map(() => ""),
  });
  const [dirty, mark] = useState(false);
  const patch = (fields) => {
    mark(true);
    set({ ...form, ...fields });
  };
  const confirm = useConfirm();
  useUnsavedGuard(dirty);
  const scored = form.disposition === "scored";
  return (
    <Dialog
      wide
      title={task.step.question}
      onClose={async () => {
        if (
          !busy &&
          (!dirty ||
            (await confirm({
              title: "Discard this review?",
              confirmLabel: "Discard",
            })))
        )
          close();
      }}
      footer={
        !archived && (
          <Button
            variant="primary"
            loading={busy}
            disabled={
              !dirty ||
              !form.rationale.trim() ||
              form.links.includes("") ||
              (scored &&
                (form.score === "" ||
                  +form.score < 0 ||
                  +form.score > 100 ||
                  form.confidence === "unknown" ||
                  !form.links.includes("supports")))
            }
            onClick={() =>
              save({
                ...form,
                score: scored ? Number(form.score) : null,
                task: task.id,
                revision: old?.revision || 0,
              })
            }
          >
            Save decision
          </Button>
        )
      }
    >
      {error && <Callout tone="danger">{error}</Callout>}
      <Section
        title={task.step.dimension + " · " + task.step.weight + "%"}
        description={
          "Skill v" +
          task.skillVersion +
          " · Missing evidence: " +
          task.step.missing
        }
      >
        <p>{task.step.evidence}</p>
        {task.result?.fields ? (
          Object.entries(task.result.fields).map(([key, v]) => (
            <p key={key}>
              <strong>{key}</strong> {String(v)}
            </p>
          ))
        ) : (
          <Callout>{task.reason || "No completed finding"}</Callout>
        )}
        {old && (
          <p>
            Decision {old.revision} · {date(old.created_at)}
          </p>
        )}
      </Section>
      {sources.length === 0 && (
        <Callout>
          No captured sources. Record the evidence gap or leave the question
          unresolved.
        </Callout>
      )}
      {sources.map((url, i) => {
        const capture = task.result.captures?.[i];
        return (
          <Section
            key={i}
            title={capture?.title || "Source " + (i + 1)}
            description={date(capture?.capturedAt || task.result.capturedAt)}
          >
            <p>
              {/^https:\/\//i.test(url) ? (
                <a href={url} rel="noreferrer" target="_blank">
                  {url}
                </a>
              ) : (
                url
              )}
            </p>
            <p>
              {capture?.excerpt ||
                "No excerpt was captured. Check the source directly."}
            </p>
            <Field label={"Source " + (i + 1) + " assessment"}>
              <Select
                disabled={archived}
                value={form.links[i]}
                onChange={(e) =>
                  patch({
                    links: form.links.map((v, j) =>
                      j === i ? e.target.value : v,
                    ),
                  })
                }
              >
                <option value="">Select relation</option>
                <option value="supports">Supports finding</option>
                <option value="contradicts">Contradicts finding</option>
                <option value="irrelevant">Not relevant</option>
              </Select>
            </Field>
          </Section>
        );
      })}
      <FieldGrid>
        <Field label="Decision">
          <Select
            disabled={archived}
            value={form.disposition}
            onChange={(e) => patch({ disposition: e.target.value })}
          >
            <option value="unresolved">Unresolved</option>
            <option value="missing">Missing evidence</option>
            <option value="scored" disabled={!sources.length}>
              Scored
            </option>
          </Select>
        </Field>
        <Field label="Confidence">
          <Select
            disabled={archived}
            value={form.confidence}
            onChange={(e) => patch({ confidence: e.target.value })}
          >
            {["unknown", "low", "medium", "high"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        {scored && (
          <Field label="Score (0–100)">
            <TextInput
              disabled={archived}
              type="number"
              min="0"
              max="100"
              value={form.score}
              onChange={(e) => patch({ score: e.target.value })}
            />
          </Field>
        )}
      </FieldGrid>
      <Field
        label="Rationale"
        hint="Explain the score, gaps and how any contradictory evidence was resolved."
      >
        <Textarea
          disabled={archived}
          rows={4}
          maxLength={3000}
          value={form.rationale}
          onChange={(e) => patch({ rationale: e.target.value })}
        />
      </Field>
    </Dialog>
  );
}

function Results({ output }) {
  return (
    <>
      <p>
        {output.audience} · Methodology v{output.methodVersion} · Minimum group
        size {output.minimum}
      </p>
      <DataTable
        rows={output.groups.map((g, i) => ({ ...g, id: i }))}
        columns={[
          { key: "label", label: "Group" },
          {
            key: "count",
            label: "Scored / included",
            render: (r) => (r.suppressed ? "—" : r.scored + " / " + r.count),
          },
          {
            key: "observed",
            label: "Observed / questions",
            render: (r) =>
              r.suppressed ? "—" : r.observed + " / " + r.possible,
          },
          {
            key: "mean",
            label: "Mean score",
            render: (r) =>
              r.suppressed || (
                <>
                  <meter
                    min="0"
                    max="100"
                    value={r.mean}
                    aria-label={r.label}
                  />{" "}
                  {score(r.mean)}
                </>
              ),
          },
        ]}
      />
      <p>{output.limitations}</p>
    </>
  );
}

export function Review({ archived, client, run, manage = false, log }) {
  const [team, setTeam] = useState([]);
  const [info, setInfo] = useState(null);
  const [purpose, setPurpose] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [subject, select] = useState("");
  const [detail, setDetail] = useState(null);
  const [task, edit] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, pick] = useState("");
  const confirm = useConfirm();
  const call = async (action, data = {}) => {
    const response = await request(client, action, { run, ...data });
    if (["assign", "decide", "draft", "approve"].includes(action)) {
      const event = "review_" + action;
      const meta = { run_id: run };
      if (log) log(event, meta);
      else
        recordAdminEvent(supabase, {
          eventType: "data_benchmark_" + event,
          source: "client_portal",
          clientId: client,
          meta,
        });
    }
    return response;
  };
  async function act(action, data = {}) {
    setError("");
    setBusy(true);
    try {
      if (action === "assign" || action === "team") {
        if (action === "assign") await call(action, data);
        setTeam(await call("team"));
        return;
      }
      if (action === "subjects") {
        setSubjects(await call("subjects", { purpose }));
        return;
      }
      if (action === "inspect" || action === "decide") {
        if (action === "decide") {
          await call(action, { purpose, subject, ...data });
          edit(null);
        }
        setDetail(
          await call("inspect", { purpose, subject: data.subject || subject }),
        );
        if (action === "inspect") return;
      }
      const result = await call(
        ["draft", "approve"].includes(action) ? action : "reports",
        data,
      );
      setInfo(result);
      pick(result.history[0]?.id || "");
    } catch (e) {
      if (e.code === "42501") {
        setDetail(null);
        setSubjects([]);
        setInfo(null);
        edit(null);
      }
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    act("reports");
    if (manage) act("team");
  }, [run, client]);
  const history = info?.history || [];
  const selected = history.find((h) => h.id === version);
  const eligible =
    selected &&
    selected.id === history[0]?.id &&
    selected.current &&
    !selected.approved &&
    selected.independent &&
    !info.issues &&
    selected.output.groups.some((g) => g.mean != null);
  return (
    <>
      {error && !task && <Callout tone="danger">{error}</Callout>}
      {manage && (
        <Section
          title="Review assignments"
          description="Choose another team member for this run. Approval requires a reviewer independent of the run approver and report drafter."
        >
          {!team.length && (
            <Callout>
              Add a second signed-in team member to assign a reviewer.
            </Callout>
          )}
          {team.map((u) => (
            <SettingRow
              key={u.id}
              label={u.name || u.id}
              control={
                <Switch
                  checked={u.enabled}
                  disabled={busy || (archived && !u.enabled)}
                  onChange={(enabled) => act("assign", { user: u.id, enabled })}
                />
              }
            />
          ))}
        </Section>
      )}
      {info?.assigned && (
        <Section
          title="Evidence review"
          description="Private access is recorded for this run. Choose a purpose before opening an organisation."
        >
          <FieldGrid>
            <Field label="Access purpose">
              <Select
                value={purpose}
                disabled={busy}
                onChange={(e) => {
                  setPurpose(e.target.value);
                  select("");
                  setSubjects([]);
                  setDetail(null);
                }}
              >
                <option value="">Select purpose</option>
                {purposes.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </Field>
            <Button disabled={busy || !purpose} onClick={() => act("subjects")}>
              Load organisations
            </Button>
          </FieldGrid>
          {subjects.length > 0 && (
            <Field label="Review organisation">
              <Select
                disabled={busy}
                value={subject}
                onChange={(e) => {
                  const id = e.target.value;
                  select(id);
                  setDetail(null);
                  if (id) act("inspect", { subject: id });
                }}
              >
                <option value="">Choose organisation</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {detail && (
            <>
              <StatGrid>
                <StatTile
                  label="Weighted score"
                  value={detail.issues ? "Pending" : score(detail.score)}
                />
                <StatTile
                  label="Observed"
                  value={detail.coverage + " / " + detail.total}
                />
                <StatTile
                  label="Included weight"
                  value={detail.denominator + "%"}
                />
                <StatTile label="Open findings" value={detail.issues} />
              </StatGrid>
              <p>
                {detail.rule} · Methodology v{detail.methodVersion}. Multiply
                each effective score by its included weight, then divide the sum
                by the total included weight.
              </p>
              {detail.dimensions?.map((d) => (
                <p key={d.dimension}>
                  {d.dimension} · {score(d.score)} · {d.denominator}% included
                  weight
                </p>
              ))}
              <DataTable
                rows={detail.tasks}
                columns={[
                  { key: "position", label: "Step" },
                  {
                    key: "step",
                    label: "Question",
                    render: (t) => t.step.question,
                  },
                  {
                    key: "state",
                    label: "Decision",
                    render: (t) => t.decision?.disposition || "Pending",
                  },
                  {
                    key: "calculation",
                    label: "Score × weight",
                    render: (t) =>
                      (t.calculation.effective ?? "—") +
                      " × " +
                      t.calculation.denominator,
                  },
                  {
                    key: "id",
                    label: "Evidence",
                    render: (t) => (
                      <Button
                        disabled={busy}
                        onClick={() => {
                          setError("");
                          edit(t);
                        }}
                      >
                        Review finding
                      </Button>
                    ),
                  },
                ]}
              />
            </>
          )}
        </Section>
      )}
      {detail && subject && (
        <Delivery
          archived={archived}
          key={subject + purpose}
          client={client}
          run={run}
          subject={subject}
          purpose={purpose}
          log={log}
        />
      )}
      {manage && info && (
        <Delivery
          archived={archived}
          client={client}
          run={run}
          log={log}
          baseline={
            history[0]?.approved && history[0].current ? history[0] : null
          }
        />
      )}
      {info && (
        <Section
          title="Aggregate report"
          actions={
            <Toolbar>
              <Button disabled={busy} onClick={() => act("reports")}>
                Refresh results
              </Button>
              {!archived && info.manager && (
                <Button
                  disabled={busy}
                  variant="primary"
                  onClick={() => act("draft", { digest: info.digest })}
                >
                  Create report draft
                </Button>
              )}
            </Toolbar>
          }
        >
          {info.issues > 0 && (
            <Callout tone="warn">
              {info.issues} unresolved findings. Preview scores are provisional.
            </Callout>
          )}
          <Field label="Result version">
            <Select
              value={version}
              disabled={busy}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">Current calculation</option>
              {history.map((h) => (
                <option key={h.id} value={h.id}>
                  Version {h.version} ·{" "}
                  {h.approved
                    ? "Approved"
                    : h.current
                      ? "Draft"
                      : "Stale draft"}{" "}
                  · {date(h.created)}
                </option>
              ))}
            </Select>
          </Field>
          <Results output={selected?.output || info.preview} />
          {selected && (
            <>
              <p>
                Prepared by {selected.author} · Digest{" "}
                {selected.digest.slice(0, 12)}
              </p>
              {selected.approved ? (
                <Pill>
                  Approved {date(selected.approved)} by {selected.reviewer}
                </Pill>
              ) : !selected.current || selected.id !== history[0]?.id ? (
                <Callout>
                  Superseded. Review the latest results and create a new draft.
                </Callout>
              ) : (
                !archived &&
                info.assigned && (
                  <>
                    {!selected.independent && (
                      <Callout>
                        A different reviewer must approve this version.
                      </Callout>
                    )}
                    <Button
                      disabled={busy || !eligible}
                      variant="primary"
                      onClick={async () => {
                        if (
                          await confirm({
                            title: "Approve version " + selected.version + "?",
                            body:
                              selected.output.audience +
                              ". This approval stays private to the workspace.",
                            confirmLabel: "Approve",
                          })
                        )
                          act("approve", {
                            report: selected.id,
                            digest: selected.digest,
                          });
                      }}
                    >
                      Approve version
                    </Button>
                  </>
                )
              )}
            </>
          )}
        </Section>
      )}
      {task && (
        <Decision
          archived={archived}
          task={task}
          error={error}
          busy={busy}
          close={() => {
            edit(null);
            setError("");
          }}
          save={(data) => act("decide", data)}
        />
      )}
    </>
  );
}

export function ReviewInbox({ client }) {
  const [items, setItems] = useState([]);
  const [id, choose] = useState("");
  useEffect(() => {
    let live = true;
    request(client, "inbox")
      .then((rows) => {
        if (live) setItems(rows);
      })
      .catch(() => {
        if (live) setItems([]);
      });
    return () => {
      live = false;
    };
  }, [client]);
  if (!items.length) return null;
  return (
    <>
      <Section title="Assigned reviews">
        <Field label="Benchmark and edition">
          <Select value={id} onChange={(e) => choose(e.target.value)}>
            <option value="">Choose review</option>
            {items.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {t.edition}
                {t.archived ? " · Archived" : ""}
              </option>
            ))}
          </Select>
        </Field>
      </Section>
      {id && (
        <Review
          archived={items.find((i) => i.id === id)?.archived}
          key={id}
          run={id}
          client={client}
        />
      )}
    </>
  );
}
