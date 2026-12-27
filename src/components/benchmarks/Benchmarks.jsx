import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { useClient } from "../../hooks/useClient.js";
import { canManageOrg } from "../../lib/clientAuth.js";
import { supabase } from "../../lib/supabase.js";
import { recordAdminEvent } from "../../lib/adminEvents.js";
import {
  Button,
  Callout,
  Checkbox,
  DataTable,
  Dialog,
  Field,
  FieldGrid,
  PageLayout,
  Pill,
  Section,
  Select,
  StatGrid,
  StatTile,
  TextInput,
  Textarea,
  Toolbar,
  useUnsavedGuard,
  useConfirm,
} from "../ui/index.js";
import { ReviewInbox } from "./Review.jsx";
import ErrorBoundary from "../ErrorBoundary.jsx";
import Methods from "./Methods.jsx";
import { analyse } from "./population.js";

function BenchmarkBoundary({ children }) {
  // List and detail share a path. Selecting the section again creates a new
  // history entry, even when React Router replaces the current URL.
  const { key } = useLocation();
  return (
    <ErrorBoundary
      key={key}
      scope="benchmarks"
      fallback={
        <Callout tone="danger">
          Benchmarks could not load. You can use the workspace navigation or{" "}
          <a href={window.location.pathname}>reload Benchmarks</a>.
        </Callout>
      }
    >
      {children}
    </ErrorBoundary>
  );
}

export function ClientBenchmarks() {
  const { client, contact } = useClient();
  return client && canManageOrg(contact) ? (
    <Benchmarks clientId={client.id} key={client.id} contact={contact} />
  ) : (
    <BenchmarkBoundary key={client?.id}>
      <PageLayout head={{ title: "Benchmarks" }}>
        {client && (
          <ReviewInbox key={"review-" + client.id} client={client.id} />
        )}
        {client && (
          <Methods key={client.id} client={client.id} contact={contact} />
        )}
      </PageLayout>
    </BenchmarkBoundary>
  );
}

const blank = () => ({ name: "", segments: [], excluded: [] });
const fields = { country: "Country", city: "City", labels: "Classification" };
const columns = [
  {
    key: "name",
    label: "Organisation",
    render: (r) => (
      <>
        {r.name}
        {r.website && <div>{r.website}</div>}
      </>
    ),
  },
  {
    key: "city",
    label: "Location",
    render: (r) => [r.city, r.country].filter(Boolean).join(", ") || "—",
  },
  {
    key: "labels",
    label: "Classifications",
    render: (r) => r.labels.join(", ") || "—",
  },
];

function Importer({ directories, organisations, call, save, busy }) {
  const [source, setSource] = useState("");
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let live = true;
    setRows([]);
    setSelected([]);
    setCategory("");
    setSearch("");
    setError("");
    if (source) {
      setLoading(true);
      call("preview", { directory_id: source })
        .then((data) => {
          if (live) setRows(data);
        })
        .catch((e) => {
          if (live) setError(e.message);
        })
        .finally(() => {
          if (live) setLoading(false);
        });
    } else setLoading(false);
    return () => {
      live = false;
    };
  }, [source]);
  const previous = new Set(
    organisations
      .filter((o) => o.directory_id === source)
      .map((o) => o.entry_id),
  );
  const visible = rows.filter(
    (r) =>
      !previous.has(r.id) &&
      (!category || r.labels.includes(category)) &&
      [r.name, r.website, r.city, r.country]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  return (
    <>
      <Field label="Source directory">
        <Select value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="">Choose a directory</option>
          {directories.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
      </Field>
      {error && <Callout tone="danger">{error}</Callout>}
      {source && (
        <>
          <FieldGrid>
            <Field label="Search entries">
              <TextInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Field>
            <Field label="Classification">
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All classifications</option>
                {[...new Set(rows.flatMap((r) => r.labels))].sort().map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </Select>
            </Field>
          </FieldGrid>
          <DataTable
            loading={loading}
            selectable
            columns={columns}
            rows={visible}
            selected={selected.filter((id) => visible.some((r) => r.id === id))}
            onSelectedChange={(ids) =>
              setSelected([
                ...selected.filter((id) => !visible.some((r) => r.id === id)),
                ...ids,
              ])
            }
            empty="No matching entries left to copy."
          />
          <p>
            Copies include the fields shown. Previously copied entries are
            hidden. Selections persist across filters.
          </p>
          <Button
            variant="primary"
            loading={busy}
            disabled={!selected.length}
            onClick={() =>
              save("copy", {
                directory_id: source,
                rows: rows.filter((r) => selected.includes(r.id)),
              })
            }
          >
            Copy selected ({selected.length})
          </Button>
        </>
      )}
    </>
  );
}

export default function Benchmarks(props) {
  return (
    <BenchmarkBoundary key={props.clientId}>
      <BenchmarkWorkspace {...props} />
    </BenchmarkBoundary>
  );
}

function BenchmarkWorkspace({ clientId, staff = false, contact }) {
  const [list, setList] = useState([]);
  const [data, setData] = useState(null);
  const [lockedId, setLockedId] = useState(null);
  const [draft, setDraft] = useState(blank);
  const locked = !!draft.id && draft.id === lockedId;
  const [dirty, setDirty] = useState(false);
  const [modal, setModal] = useState("");
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { user } = useAuth();
  const bid = data?.benchmark.id;
  async function call(action, params = {}) {
    const { data: result, error: failure } = await supabase.rpc(
      "benchmark_workspace",
      {
        p_client: clientId,
        p_action: action,
        p_data: { benchmark_id: bid, ...params },
      },
    );
    if (failure) throw failure;
    return result;
  }
  useEffect(() => {
    let live = true;
    call("list")
      .then((items) => {
        if (live) setList(items);
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, []);
  useUnsavedGuard(dirty);
  const confirmDiscard = useConfirm();
  const edit = (patch) => {
    setDirty(true);
    setDraft({ ...draft, ...patch });
    setNotice("");
  };
  const discard = () =>
    !dirty ||
    confirmDiscard({
      title: "Discard unsaved edition changes?",
      confirmLabel: "Discard",
      tone: "danger",
    });
  const show = (name, row = {}) => {
    setError("");
    setNotice("");
    setForm(row);
    setModal(name);
  };
  const report = (event, meta) =>
    recordAdminEvent(supabase, {
      eventType: "data_benchmark_" + event,
      source: staff ? "admin_dashboard" : "client_portal",
      clientId,
      meta: {
        actor_user_id: user?.id,
        client_id: clientId,
        actor_admin_scope: staff
          ? "platform_admin"
          : contact?.role === "owner"
            ? "client_owner"
            : "client_manager",
        actor_contact_id: contact?.id,
        actor_role: staff ? "admin" : contact?.role,
        benchmark_id: bid,
        ...meta,
      },
    });
  async function save(action, params = {}) {
    setBusy(true);
    setError("");
    setNotice("");
    if (action === "copy")
      report("copy_requested", { count: params.rows.length });
    try {
      if (action === "list") {
        setList(await call("list"));
        setData(null);
        setDraft(blank());
        setLockedId(null);
        setDirty(false);
        return;
      }
      const result = action === "open" ? params : await call(action, params);
      const id = ["create", "open"].includes(action) ? result.id : bid;
      if (action !== "open")
        report(action + "_completed", {
          benchmark_id: id,
          record_id: result.id,
          copied: result.copied,
          skipped: result.skipped,
        });
      setModal("");
      const fresh = await call("open", { benchmark_id: id });
      setData(fresh);
      if (["open", "create", "edition"].includes(action)) {
        setDraft(
          fresh.editions.find((d) => d.id === result.id) ||
            fresh.editions[0] ||
            blank(),
        );
        setDirty(false);
      }
      if (action !== "open")
        setNotice(
          action === "copy"
            ? `Copied ${result.copied}. Skipped ${result.skipped}.`
            : action === "edition"
              ? "Edition draft saved."
              : action === "create"
                ? "Benchmark created."
                : "Organisation saved.",
        );
    } catch (e) {
      setError(
        e.code === "23505" ? "This edition name is already in use." : e.message,
      );
      if (action === "copy")
        report("copy_failed", { error: e.code || "request_failed" });
    } finally {
      setBusy(false);
    }
  }
  const input = (key, label, extra = {}) => (
    <Field label={label}>
      <TextInput
        {...extra}
        value={form[key] ?? ""}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </Field>
  );
  const rows = data?.organisations || [];
  const stats = analyse(rows, draft);
  const updateRule = (i, patch) =>
    edit({
      segments: draft.segments.map((rule, j) =>
        j === i ? { ...rule, ...patch } : rule,
      ),
    });
  const issue = error && <Callout tone="danger">{error}</Callout>;
  return (
    <PageLayout
      head={{
        title: data?.benchmark.name || "Benchmarks",
        subtitle:
          data?.benchmark.purpose ||
          "Build a comparison group from directory entries and individual organisations.",
        eyebrow: data ? "Benchmarks" : undefined,
        actions: data ? (
          <Button
            disabled={busy}
            onClick={async () => (await discard()) && save("list")}
          >
            All benchmarks
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => show("create")}
          >
            New benchmark
          </Button>
        ),
      }}
    >
      {!data && <ReviewInbox client={clientId} />}
      {!modal && issue}
      {notice && <Callout>{notice}</Callout>}
      {!data ? (
        <Section title="Workspace benchmarks" flush>
          <DataTable
            loading={busy}
            rows={list}
            columns={[
              {
                key: "name",
                label: "Benchmark",
                render: (r) => (
                  <Button
                    variant="ghost"
                    onClick={() => save("open", { id: r.id })}
                  >
                    {r.name}
                  </Button>
                ),
              },
              { key: "purpose", label: "Purpose" },
            ]}
            empty="Create a benchmark to start selecting organisations."
          />
        </Section>
      ) : (
        <>
          {!locked && (
            <StatGrid>
              <StatTile
                label="Included"
                value={stats.total}
                sub={`Of ${rows.length} organisations`}
              />
              <StatTile label="In multiple segments" value={stats.overlap} />
              <StatTile label="Missing segment fields" value={stats.missing} />
              <StatTile
                label="Possible duplicates"
                value={stats.duplicates.size}
              />
            </StatGrid>
          )}
          <Section
            title={locked ? "Frozen edition" : "Edition draft"}
            description={
              locked
                ? "Choose New edition to use the current organisation records."
                : "Drafts include new organisations automatically. Exclusions and segment rules belong to this edition."
            }
            actions={
              !locked && (
                <Button
                  loading={busy}
                  variant="primary"
                  disabled={
                    !draft.name.trim() ||
                    draft.segments.some(
                      (s) => !s.name.trim() || !s.value.trim(),
                    )
                  }
                  onClick={() => save("edition", draft)}
                >
                  Save draft
                </Button>
              )
            }
          >
            <FieldGrid>
              <Field label="Edition">
                <Select
                  value={draft.id || ""}
                  onChange={async (e) => {
                    const next = e.target.value;
                    if (await discard()) {
                      setDraft(
                        data.editions.find((d) => d.id === next) || blank(),
                      );
                      setDirty(false);
                      setNotice("");
                    }
                  }}
                >
                  <option value="">New edition</option>
                  {data.editions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Edition name">
                <TextInput
                  maxLength={180}
                  disabled={locked}
                  value={draft.name}
                  onChange={(e) => edit({ name: e.target.value })}
                  placeholder="e.g. 2026"
                />
              </Field>
            </FieldGrid>
            {!locked &&
              draft.segments.map((rule, i) => (
                <FieldGrid key={i}>
                  <Field label="Segment name">
                    <TextInput
                      value={rule.name}
                      onChange={(e) => updateRule(i, { name: e.target.value })}
                    />
                  </Field>
                  <Field label="Match field">
                    <Select
                      value={rule.field}
                      onChange={(e) =>
                        updateRule(i, { field: e.target.value, value: "" })
                      }
                    >
                      {Object.entries(fields).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={`Equals · ${stats.counts[i]} matching`}>
                    <Select
                      value={rule.value}
                      onChange={(e) => updateRule(i, { value: e.target.value })}
                    >
                      <option value="">Choose value</option>
                      {[
                        ...new Set(
                          [
                            rule.value,
                            ...rows.flatMap((o) => o[rule.field]),
                          ].filter(Boolean),
                        ),
                      ]
                        .sort()
                        .map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                    </Select>
                  </Field>
                  <Button
                    onClick={() =>
                      edit({
                        segments: draft.segments.filter((_, j) => i !== j),
                      })
                    }
                  >
                    Remove segment
                  </Button>
                </FieldGrid>
              ))}
            {!locked && (
              <Toolbar>
                <Button
                  onClick={() =>
                    edit({
                      segments: [
                        ...draft.segments,
                        { name: "", field: "country", value: "" },
                      ],
                    })
                  }
                >
                  Add segment
                </Button>
                {dirty && <Pill tone="warn">Unsaved draft</Pill>}
              </Toolbar>
            )}
          </Section>
          {!locked && (
            <Section
              title="Organisations"
              description="Include one record from each duplicate pair or keep both if they are distinct. Edits apply across drafts of this benchmark."
              actions={
                <>
                  <Button
                    disabled={busy || !data.directories.length}
                    onClick={() => show("copy")}
                  >
                    Copy from directory
                  </Button>
                  <Button disabled={busy} onClick={() => show("organisation")}>
                    Add organisation
                  </Button>
                </>
              }
            >
              <DataTable
                rows={rows}
                empty="Add an organisation directly or copy entries from a directory."
                columns={[
                  {
                    key: "included",
                    label: "Include",
                    render: (r) => (
                      <Checkbox
                        aria-label={`Include ${r.name}`}
                        checked={stats.members.has(r.id)}
                        onChange={(e) =>
                          edit({
                            excluded: e.target.checked
                              ? draft.excluded.filter((id) => id !== r.id)
                              : [...draft.excluded, r.id],
                          })
                        }
                      />
                    ),
                  },
                  ...columns,
                  {
                    key: "source",
                    label: "Source",
                    render: (r) =>
                      r.entry_id
                        ? data.directories.find((d) => d.id === r.directory_id)
                            ?.name || "Directory copy"
                        : "Direct",
                  },
                  {
                    key: "segments",
                    label: "Segments",
                    render: (r) => (
                      <>
                        {stats.members.get(r.id)?.join(", ") || "—"}{" "}
                        {stats.duplicates.has(r.id) && (
                          <Pill tone="warn">Check duplicate</Pill>
                        )}
                      </>
                    ),
                  },
                  {
                    key: "edit",
                    label: "Details",
                    render: (r) => (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          show("organisation", {
                            ...r,
                            terms: r.labels.join("\n"),
                          })
                        }
                      >
                        Edit
                      </Button>
                    ),
                  },
                ]}
              />
            </Section>
          )}
        </>
      )}
      {!busy && (
        <Methods
          key={bid || "library"}
          client={clientId}
          staff={staff}
          contact={contact}
          edition={data ? draft : null}
          setLockedId={setLockedId}
          rows={rows}
          dirty={dirty}
        />
      )}
      {modal && (
        <Dialog
          wide={modal === "copy"}
          title={
            modal === "copy"
              ? "Copy from directory"
              : modal === "create"
                ? "New benchmark"
                : form.id
                  ? "Edit organisation"
                  : "Add organisation"
          }
          onClose={() => {
            if (!busy) {
              setModal("");
              setError("");
            }
          }}
        >
          {issue}
          {modal === "copy" ? (
            <Importer
              directories={data.directories}
              organisations={rows}
              call={call}
              save={save}
              busy={busy}
            />
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!busy && form.name?.trim())
                  save(
                    modal,
                    modal === "create"
                      ? form
                      : {
                          ...form,
                          labels: [
                            ...new Set(
                              (form.terms || "")
                                .split("\n")
                                .map((v) => v.trim())
                                .filter(Boolean),
                            ),
                          ],
                        },
                  );
              }}
            >
              {input("name", "Name", {
                required: true,
                maxLength: modal === "create" ? 180 : 500,
              })}
              {modal === "create" ? (
                <Field label="Purpose">
                  <Textarea
                    maxLength={2000}
                    value={form.purpose || ""}
                    onChange={(e) =>
                      setForm({ ...form, purpose: e.target.value })
                    }
                  />
                </Field>
              ) : (
                <>
                  {input("website", "Website")}
                  <FieldGrid>
                    {input("city", "City")}
                    {input("country", "Country")}
                  </FieldGrid>
                  <Field
                    label="Classifications"
                    hint="One per line, e.g. Sector: Health"
                  >
                    <Textarea
                      value={form.terms || ""}
                      onChange={(e) =>
                        setForm({ ...form, terms: e.target.value })
                      }
                    />
                  </Field>
                </>
              )}
              <Button
                type="submit"
                variant="primary"
                loading={busy}
                disabled={!form.name?.trim()}
              >
                {modal === "create" ? "Create benchmark" : "Save organisation"}
              </Button>
            </form>
          )}
        </Dialog>
      )}
    </PageLayout>
  );
}
