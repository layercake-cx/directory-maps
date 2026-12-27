import Execution from "./Execution.jsx";
import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { recordAdminEvent } from "../../lib/adminEvents.js";
import { useAuth } from "../../hooks/useAuth.js";
import {
  Button,
  Callout,
  CheckboxGroup,
  DataTable,
  Dialog,
  Field,
  FieldGrid,
  Pill,
  Section,
  Select,
  SettingRow,
  Switch,
  TextInput,
  Textarea,
  useConfirm,
  useUnsavedGuard,
} from "../ui/index.js";

const kinds = { skill: "skill", method: "methodology" };
const operations = [
  { value: "search", label: "Public search" },
  { value: "fetch_public", label: "Read public pages" },
  { value: "model", label: "Language model" },
];
const step = () => ({
  dimension: "",
  question: "",
  skill: "",
  evidence: "",
  missing: "review",
  weight: 100,
  depends: [],
});
const fresh = (kind) => ({
  name: "",
  kind,
  body:
    kind === "skill"
      ? {
          instructions: "",
          inputs: [{ name: "organisation", type: "text" }],
          outputs: [{ name: "finding", type: "text" }],
          tools: ["search", "model"],
          timeout: 60,
          retries: 1,
          cost: 100,
        }
      : { steps: [step()] },
});
const version = (d) => d.name + " · v" + d.version;
const patchRow = (items, index, patch) =>
  items.map((item, i) => (i === index ? { ...item, ...patch } : item));

async function request(client, action, data = {}) {
  const { data: value, error } = await supabase.rpc("benchmark_methods", {
    p_client: client,
    p_action: action,
    p_data: data,
  });
  if (error) throw error;
  return value;
}

function Skill({ body, patch }) {
  return (
    <>
      <Field
        label="Instructions"
        hint="Describe the research task in plain language. Tools are restricted to public information."
      >
        <Textarea
          rows={4}
          value={body.instructions}
          onChange={(e) => patch({ instructions: e.target.value })}
        />
      </Field>
      <CheckboxGroup
        legend="Allowed tools"
        options={operations}
        value={body.tools}
        onChange={(tools) => patch({ tools })}
      />
      {["inputs", "outputs"].map((key) => (
        <Section
          key={key}
          title={key === "inputs" ? "Inputs" : "Outputs"}
          description="Start names with a letter. Use letters, numbers and underscores."
        >
          {body[key].map((item, i) => (
            <FieldGrid key={i}>
              <Field label={key + " field " + (i + 1)}>
                <TextInput
                  value={item.name}
                  onChange={(e) =>
                    patch({
                      [key]: patchRow(body[key], i, { name: e.target.value }),
                    })
                  }
                />
              </Field>
              <Field label="Type">
                <Select
                  value={item.type}
                  onChange={(e) =>
                    patch({
                      [key]: patchRow(body[key], i, { type: e.target.value }),
                    })
                  }
                >
                  {["text", "url", "number", "boolean"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </Select>
              </Field>
              <Button
                size="sm"
                disabled={body[key].length === 1}
                onClick={() =>
                  patch({ [key]: body[key].filter((_, j) => i !== j) })
                }
              >
                Remove field
              </Button>
            </FieldGrid>
          ))}
          <Button
            disabled={body[key].length >= 40}
            onClick={() =>
              patch({ [key]: [...body[key], { name: "", type: "text" }] })
            }
          >
            Add {key === "inputs" ? "input" : "output"}
          </Button>
        </Section>
      ))}
      <FieldGrid>
        {[
          ["timeout", "Timeout (seconds)", 1, 300],
          ["retries", "Retries", 0, 3],
          ["cost", "Maximum cost per attempt (pence)", 1, 100000],
        ].map(([key, label, min, max]) => (
          <Field key={key} label={label} hint={min + " to " + max}>
            <TextInput
              type="number"
              min={min}
              max={max}
              value={body[key]}
              onChange={(e) =>
                patch({
                  [key]: e.target.value === "" ? "" : Number(e.target.value),
                })
              }
            />
          </Field>
        ))}
      </FieldGrid>
    </>
  );
}

function Method({ body, patch, skills }) {
  const steps = body.steps;
  const total = steps.reduce((n, s) => n + Number(s.weight), 0);
  return (
    <>
      <Callout>
        Weights total {Number(total.toFixed(4))}% of 100%. Each question uses a
        published skill version.
      </Callout>
      {steps.map((s, i) => {
        const change = (value) => patch({ steps: patchRow(steps, i, value) });
        return (
          <Section
            key={i}
            title={"Step " + (i + 1)}
            actions={
              <Button
                size="sm"
                disabled={steps.length === 1}
                onClick={() =>
                  patch({
                    steps: steps
                      .filter((_, j) => j !== i)
                      .map((r) => ({
                        ...r,
                        depends: r.depends
                          .filter((n) => n !== i + 1)
                          .map((n) => (n > i + 1 ? n - 1 : n)),
                      })),
                  })
                }
              >
                Remove step
              </Button>
            }
          >
            <FieldGrid>
              <Field label="Dimension">
                <TextInput
                  value={s.dimension}
                  onChange={(e) => change({ dimension: e.target.value })}
                />
              </Field>
              <Field label="Weight (%)">
                <TextInput
                  type="number"
                  min="0.01"
                  max="100"
                  step="0.01"
                  value={s.weight}
                  onChange={(e) =>
                    change({
                      weight:
                        e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                />
              </Field>
            </FieldGrid>
            <Field label="Research question">
              <TextInput
                value={s.question}
                onChange={(e) => change({ question: e.target.value })}
              />
            </Field>
            <Field label="Evidence required">
              <Textarea
                value={s.evidence}
                onChange={(e) => change({ evidence: e.target.value })}
              />
            </Field>
            <FieldGrid>
              <Field label="Published skill">
                <Select
                  value={s.skill}
                  onChange={(e) => change({ skill: e.target.value })}
                >
                  <option value="">Choose skill version</option>
                  {skills.map((d) => (
                    <option value={d.id} key={d.id}>
                      {version(d)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Missing evidence">
                <Select
                  value={s.missing}
                  onChange={(e) => change({ missing: e.target.value })}
                >
                  <option value="review">Require review</option>
                  <option value="exclude">Exclude from score</option>
                  <option value="zero">Score zero</option>
                </Select>
              </Field>
            </FieldGrid>
            {i > 0 && (
              <CheckboxGroup
                legend="Wait for earlier steps"
                options={steps.slice(0, i).map((r, j) => ({
                  value: j + 1,
                  label: j + 1 + ". " + (r.question || "Untitled question"),
                }))}
                value={s.depends}
                onChange={(depends) => change({ depends })}
              />
            )}
          </Section>
        );
      })}
      <Button
        disabled={steps.length >= 100}
        onClick={() => patch({ steps: [...steps, { ...step(), weight: 0 }] })}
      >
        Add step
      </Button>
    </>
  );
}

function EditionCheck({
  client,
  edition,
  rows,
  dirty,
  methods,
  log,
  owner,
  setLockedId,
  archived,
}) {
  const [frozen, setFrozen] = useState(edition.frozen);
  const [method, choose] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    request(client, "selection", { edition: edition.id })
      .then((r) => {
        if (active) choose(r.method || edition.method_id || "");
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [client, edition.id, edition.method_id]);
  async function validate() {
    setBusy(true);
    setResult(null);
    setError("");
    try {
      const included = new Set(edition.included);
      const members = rows
        .filter((r) => included.has(r.id))
        .map(({ id, revision }) => ({ id, revision }))
        .sort((a, b) => a.id.localeCompare(b.id));
      const data = await request(client, "preview", {
        benchmark: edition.benchmark_id,
        edition: edition.id,
        revision: edition.revision,
        method,
        members,
      });
      setResult(data);
      log("edition_validated", {
        edition_id: edition.id,
        benchmark_id: edition.benchmark_id,
        method_id: method,
        count: members.length,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {!archived && !frozen && (
        <Section
          title="Validate edition"
          description="Check and save the planned inputs before research. Validation leaves the edition editable and makes no provider calls."
        >
          {dirty ? (
            <Callout>Save draft changes before validating.</Callout>
          ) : (
            <>
              <Field label="Methodology version">
                <Select
                  disabled={busy}
                  value={method}
                  onChange={(e) => {
                    choose(e.target.value);
                    setResult(null);
                    setError("");
                  }}
                >
                  <option value="">Choose published methodology</option>
                  {methods.map((d) => (
                    <option key={d.id} value={d.id}>
                      {version(d)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button
                variant="primary"
                loading={busy}
                disabled={!method}
                onClick={validate}
              >
                Validate edition
              </Button>
              {error && <Callout tone="danger">{error}</Callout>}
              {result && (
                <>
                  <Callout title="Inputs validated">
                    {edition.name} · revision {result.revision} ·{" "}
                    {result.members.length} organisations ·{" "}
                    {version(methods.find((d) => d.id === method))}
                  </Callout>
                  {result.segments.length > 0 && (
                    <DataTable
                      columns={[
                        { key: "name", label: "Segment" },
                        { key: "count", label: "Organisations" },
                      ]}
                      rows={result.segments.map((r, i) => ({ ...r, id: i }))}
                    />
                  )}
                  <DataTable
                    columns={[
                      { key: "step", label: "Step" },
                      { key: "name", label: "Skill" },
                      { key: "version", label: "Version" },
                    ]}
                    rows={result.skills.map((s, i) => ({
                      ...s,
                      id: i,
                      step: i + 1,
                    }))}
                  />
                </>
              )}
            </>
          )}
        </Section>
      )}
      <Execution
        archived={archived}
        client={client}
        edition={edition}
        preview={result}
        dirty={dirty}
        log={log}
        onFrozen={(value) => {
          setFrozen(value);
          setLockedId(value ? edition.id : null);
        }}
        owner={owner}
      />
    </>
  );
}

export default function Methods({
  client,
  contact,
  staff,
  edition,
  rows,
  dirty,
  setLockedId,
  archived,
}) {
  const { user } = useAuth();
  const [library, setLibrary] = useState(null);
  const [editor, setEditor] = useState(null);
  const [modified, setModified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const confirm = useConfirm();
  useUnsavedGuard(modified);
  useEffect(() => {
    let active = true;
    request(client, "library")
      .then((r) => {
        if (active) setLibrary(r);
      })
      .catch((e) => {
        if (active && e.code !== "42501") setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [client]);
  const log = (event, meta) =>
    recordAdminEvent(supabase, {
      eventType: "data_benchmark_" + event,
      source: staff ? "admin_dashboard" : "client_portal",
      clientId: client,
      meta: {
        ...meta,
        actor_user_id: user?.id,
        actor_contact_id: contact?.id,
        actor_role: staff ? "admin" : contact?.role,
        actor_admin_scope: staff
          ? "platform_admin"
          : contact?.role === "owner"
            ? "client_owner"
            : contact?.role === "manager"
              ? "client_manager"
              : "client_member",
        client_id: client,
      },
    });
  async function apply(action, data) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const r = await request(client, action, data);
      log(
        action === "author"
          ? "author_changed"
          : action === "draft"
            ? "draft_saved"
            : "version_published",
        action === "author"
          ? { target_user_id: data.user, enabled: data.enabled }
          : { record_id: r.id, kind: data.kind, version: r.version },
      );
      setModified(false);
      setEditor(null);
      setNote(
        action === "author"
          ? "Author access updated."
          : (action === "draft" ? "Draft saved" : "Published") +
              " · " +
              data.name +
              " v" +
              r.version,
      );
      setLibrary(await request(client, "library"));
    } catch (e) {
      setError(
        e.code === "23505"
          ? "This revision already exists. Open your draft or the latest published version."
          : e.message,
      );
    } finally {
      setBusy(false);
    }
  }
  const open = (d) => {
    setNote("");
    setError("");
    setEditor(d);
  };
  const patch = (body) => {
    setModified(true);
    setEditor({ ...editor, body: { ...editor.body, ...body } });
  };
  if (!library) return error ? <Callout tone="danger">{error}</Callout> : null;
  const published = library.items.filter((d) => d.published);
  const skills = published.filter((d) => d.kind === "skill");
  const methods = published.filter((d) => d.kind === "method");
  const title = editor && kinds[editor.kind];
  const submit = (action) =>
    apply(action, {
      name: editor.name,
      kind: editor.kind,
      base: editor.id,
      body: editor.body,
    });
  return (
    <>
      {error && !editor && <Callout tone="danger">{error}</Callout>}
      {note && <Callout>{note}</Callout>}
      {edition?.id && library.manager && (
        <EditionCheck
          archived={archived}
          setLockedId={setLockedId}
          owner={contact?.role === "owner"}
          key={JSON.stringify([
            edition.id,
            edition.revision,
            dirty,
            rows.map((r) => [r.id, r.revision]),
          ])}
          client={client}
          edition={edition}
          dirty={dirty}
          rows={rows}
          methods={methods}
          log={log}
        />
      )}
      {!edition && (
        <>
          {" "}
          <Section
            title="Research library"
            description="Published versions are shared within this customer workspace. Drafts are personal."
            actions={
              <>
                <Button onClick={() => open(fresh("skill"))}>New skill</Button>
                <Button
                  disabled={!skills.length}
                  onClick={() => open(fresh("method"))}
                >
                  New methodology
                </Button>
              </>
            }
          >
            <DataTable
              rows={library.items}
              empty="Publish a skill first, then combine skill versions into a methodology."
              columns={[
                { key: "name", label: "Name" },
                {
                  key: "kind",
                  label: "Type",
                  render: (r) =>
                    r.kind === "method" ? "Methodology" : "Skill",
                },
                {
                  key: "version",
                  label: "Version",
                  render: (r) => (
                    <Pill>
                      {r.published ? "Published" : "Draft"} v{r.version}
                    </Pill>
                  ),
                },
                {
                  key: "edit",
                  label: "Action",
                  render: (r) => (
                    <Button size="sm" disabled={busy} onClick={() => open(r)}>
                      {r.published ? "View or revise" : "Edit draft"}
                    </Button>
                  ),
                },
              ]}
            />
          </Section>
          {library.manager && !rows && library.team.length > 0 && (
            <Section
              title="Research authors"
              description="Grant existing team members access to this library. Author access alone does not include organisation records."
            >
              {library.team.map((m) => (
                <SettingRow
                  key={m.id}
                  label={m.name || m.id}
                  control={
                    <Switch
                      checked={m.enabled}
                      disabled={busy}
                      onChange={(enabled) =>
                        apply("author", { user: m.id, enabled })
                      }
                    />
                  }
                />
              ))}
            </Section>
          )}
          {editor && (
            <Dialog
              wide
              title={editor.id ? version(editor) : "New " + title}
              onClose={async () => {
                if (
                  !busy &&
                  (!modified ||
                    (await confirm({
                      title: "Discard changes?",
                      confirmLabel: "Discard",
                    })))
                ) {
                  setEditor(null);
                  setModified(false);
                  setError("");
                }
              }}
              footer={
                <>
                  <Button
                    disabled={busy || !editor.name.trim()}
                    onClick={() => submit("draft")}
                  >
                    Save {title} draft
                  </Button>
                  <Button
                    variant="primary"
                    loading={busy}
                    disabled={!editor.name.trim()}
                    onClick={() => submit("publish")}
                  >
                    Publish {title}
                  </Button>
                </>
              }
            >
              {error && <Callout tone="danger">{error}</Callout>}
              {editor.published && (
                <Callout>
                  Saving creates a new revision. The published version remains
                  available.
                </Callout>
              )}
              <Field label="Title">
                <TextInput
                  maxLength={180}
                  value={editor.name}
                  onChange={(e) => {
                    setModified(true);
                    setEditor({ ...editor, name: e.target.value });
                  }}
                />
              </Field>
              {editor.kind === "skill" ? (
                <Skill body={editor.body} patch={patch} />
              ) : (
                <Method body={editor.body} patch={patch} skills={skills} />
              )}
            </Dialog>
          )}
        </>
      )}
    </>
  );
}
