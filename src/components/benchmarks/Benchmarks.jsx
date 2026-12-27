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
  Tabs,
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

const blank = () => ({ name: "", segments: [], included: [] });
const defaults = {
  search_location: "GB",
  research_language: "en-GB",
  reporting_language: "en-GB",
  display_currency: "GBP",
};
const sections = ["Overview", "Organisations", "Editions", "Settings"].map(
  (label) => ({ label, key: label }),
);
const actions = {
  create: "Benchmark created.",
  settings: "Settings saved.",
  archive: "Benchmark archived.",
  restore: "Benchmark restored.",
  duplicate: "Benchmark copied.",
  duplicate_edition: "Edition copied. Validate the draft before research.",
  edition: "Edition draft saved.",
  organisation: "Organisation saved.",
};
function Preferences({ form, change }) {
  const setting = (key, label, choices) => (
    <Field label={label}>
      <Select
        value={form[key]}
        onChange={(e) => change({ ...form, [key]: e.target.value })}
      >
        {Object.entries(choices).map(([code, text]) => (
          <option key={code} value={code}>
            {text}
          </option>
        ))}
      </Select>
    </Field>
  );
  const languages = {
    "en-GB": "English (UK)",
    "en-US": "English (US)",
    "cy-GB": "Welsh",
    "fr-FR": "French",
    "de-DE": "German",
    "es-ES": "Spanish",
    "en-AU": "English (Australia)",
    "en-CA": "English (Canada)",
    "en-IE": "English (Ireland)",
  };
  return (
    <FieldGrid>
      {setting("search_location", "Search location", {
        GB: "United Kingdom",
        IE: "Ireland",
        US: "United States",
        CA: "Canada",
        AU: "Australia",
        NZ: "New Zealand",
        FR: "France",
        DE: "Germany",
        ES: "Spain",
      })}
      {setting("research_language", "Research language", languages)}
      {setting("reporting_language", "Reporting language", languages)}
      {setting(
        "display_currency",
        "Display currency",
        Object.fromEntries(
          ["GBP", "EUR", "USD", "CAD", "AUD", "NZD"].map((c) => [c, c]),
        ),
      )}
    </FieldGrid>
  );
}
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
  const [tab, setTab] = useState("Overview");
  const benchmark = data?.benchmark;
  const archived = !!benchmark?.archived_at;
  const frozen = !!draft.frozen || (!!draft.id && draft.id === lockedId);
  const locked = archived || frozen;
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
    setForm(name === "create" ? { ...defaults } : row);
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
    const copying = ["copy", "duplicate", "duplicate_edition"].includes(action);
    if (copying)
      report(action + "_requested", {
        count: params.rows?.length,
        scope: params.scope,
      });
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
      const id = ["create", "open", "duplicate"].includes(action)
        ? result.id
        : bid;
      if (action !== "open")
        report(action + "_completed", {
          benchmark_id: id,
          record_id: result.id,
          edition_id: result.edition_id,
          scope: params.scope,
          copied: result.copied,
          skipped: result.skipped,
        });
      setModal("");
      const fresh = await call("open", { benchmark_id: id });
      setData(fresh);
      const entering = ["open", "create", "duplicate"].includes(action);
      if (entering) {
        setTab("Overview");
        setLockedId(null);
      }
      const wanted =
        action === "edition"
          ? result.id
          : action === "duplicate_edition"
            ? result.edition_id
            : entering
              ? fresh.editions[0]?.id
              : draft.id;
      setDraft(fresh.editions.find((d) => d.id === wanted) || blank());
      setDirty(false);
      if (action !== "open")
        setNotice(
          action === "copy"
            ? `Copied ${result.copied}. Skipped ${result.skipped}.`
            : actions[action],
        );
    } catch (e) {
      setError(
        e.code === "23505" ? "This edition name is already in use." : e.message,
      );
      if (copying)
        report(action + "_failed", { error: e.code || "request_failed" });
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
  const navigate = async (next) => {
    if (busy || next === tab) return;
    if (dirty && !(await discard())) return;
    if (next === "Overview") {
      await save("open", { id: bid });
      return;
    }
    if (dirty) {
      setDraft(data.editions.find((d) => d.id === draft.id) || blank());
      setDirty(false);
    }
    setTab(next);
    setNotice("");
    setError("");
  };
  const lifecycle = async () => {
    const action = archived ? "restore" : "archive";
    if (
      await confirmDiscard({
        title: archived ? "Restore benchmark?" : "Archive benchmark?",
        body: archived
          ? "Managers will be able to edit this benchmark again."
          : "Research and reports remain accessible. Existing participant access continues until expiry or revocation.",
        confirmLabel: archived ? "Restore" : "Archive",
      })
    )
      save(action, { revision: benchmark.revision });
  };
  const editionCopy = () =>
    show("duplicate_edition", {
      name: ("Copy of " + draft.name).slice(0, 180),
      edition_id: draft.id,
    });
  const duplicate = () =>
    show("duplicate", {
      name: ("Copy of " + benchmark.name).slice(0, 180),
      revision: benchmark.revision,
      scope: "settings",
      edition_id: data.editions[0]?.id,
    });
  const copying = modal === "duplicate" || modal === "duplicate_edition";
  const settings = modal === "create" || modal === "settings";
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
        subtitle: data
          ? benchmark.purpose || "Manage organisations and editions."
          : "Build a comparison group from directory entries and individual organisations.",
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
              { key: "organisation_count", label: "Organisations" },
              { key: "edition_count", label: "Editions" },
              {
                key: "latest",
                label: "Latest edition",
                render: (r) => r.latest || "—",
              },
              {
                key: "archived_at",
                label: "Status",
                render: (r) => (r.archived_at ? "Archived" : "Active"),
              },
            ]}
            empty="Create a benchmark to start selecting organisations."
          />
        </Section>
      ) : (
        <>
          <Tabs
            tabs={sections}
            current={tab}
            onSelect={navigate}
            label="Benchmark sections"
          />
          {archived && (
            <Callout>
              Archived · Read-only. Restore in Settings to make changes.
            </Callout>
          )}
          {tab === "Overview" && (
            <>
              <StatGrid>
                <StatTile label="Organisations" value={rows.length} />
                <StatTile label="Editions" value={data.editions.length} />
                <StatTile
                  label="Status"
                  value={archived ? "Archived" : "Active"}
                />
              </StatGrid>
              <Section
                title="Configuration progress"
                description="Each edition has its own participants and research configuration."
                actions={
                  <Button
                    disabled={busy}
                    onClick={() => navigate("Organisations")}
                  >
                    View organisations
                  </Button>
                }
              >
                <DataTable
                  rows={data.editions}
                  empty="Create an edition to select participants and configure research."
                  columns={[
                    {
                      key: "name",
                      label: "Edition",
                      render: (r) => (
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setDraft(r);
                            navigate("Editions");
                          }}
                        >
                          {r.name}
                        </Button>
                      ),
                    },
                    {
                      key: "included",
                      label: "Participants",
                      render: (r) => r.included.length,
                    },
                    {
                      key: "segments",
                      label: "Segments",
                      render: (r) => r.segments.length,
                    },
                    {
                      key: "method_id",
                      label: "Methodology",
                      render: (r) =>
                        r.method_id || r.frozen ? "Selected" : "Not selected",
                    },
                    {
                      key: "run_state",
                      label: "Research",
                      render: (r) => r.run_state || "Draft",
                    },
                  ]}
                />
                {!archived && (
                  <Button
                    disabled={busy}
                    onClick={() => {
                      setDraft(blank());
                      navigate("Editions");
                    }}
                  >
                    New edition
                  </Button>
                )}
              </Section>
            </>
          )}
          {tab === "Settings" && (
            <Section
              title="Benchmark settings"
              description="These preferences are saved for research configuration. Current execution limits and charges remain in GBP."
              actions={
                <Toolbar>
                  {!archived && (
                    <Button
                      disabled={busy}
                      onClick={() => show("settings", benchmark)}
                    >
                      Edit settings
                    </Button>
                  )}
                  <Button disabled={busy} onClick={duplicate}>
                    Duplicate benchmark
                  </Button>
                  <Button disabled={busy} onClick={lifecycle}>
                    {archived ? "Restore" : "Archive"}
                  </Button>
                </Toolbar>
              }
            >
              <p>
                <strong>Name</strong> {benchmark.name}
              </p>
              <p>
                <strong>Purpose</strong> {benchmark.purpose || "—"}
              </p>
              <p>
                <strong>Search location</strong>{" "}
                {new Intl.DisplayNames(["en-GB"], { type: "region" }).of(
                  benchmark.search_location,
                )}
              </p>
              <p>
                <strong>Research language</strong> {benchmark.research_language}
              </p>
              <p>
                <strong>Reporting language</strong>{" "}
                {benchmark.reporting_language}
              </p>
              <p>
                <strong>Display currency</strong> {benchmark.display_currency}
              </p>
            </Section>
          )}
          {tab === "Editions" && (
            <>
              {!locked && (
                <StatGrid>
                  <StatTile
                    label="Included"
                    value={stats.total}
                    sub={`Of ${rows.length} organisations`}
                  />
                  <StatTile
                    label="In multiple segments"
                    value={stats.overlap}
                  />
                  <StatTile
                    label="Missing segment fields"
                    value={stats.missing}
                  />
                  <StatTile
                    label="Possible duplicates"
                    value={stats.duplicates.size}
                  />
                </StatGrid>
              )}
              <Section
                title={
                  frozen
                    ? "Frozen edition"
                    : archived
                      ? "Edition"
                      : "Edition draft"
                }
                description={
                  locked
                    ? "Saved membership and segment rules are read-only."
                    : "Select participating organisations explicitly. New organisations stay unselected until added to this edition."
                }
                actions={
                  <Toolbar>
                    {draft.id && !archived && (
                      <Button disabled={busy || dirty} onClick={editionCopy}>
                        Duplicate edition
                      </Button>
                    )}
                    {!locked && (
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
                    )}
                  </Toolbar>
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
                      {!archived && <option value="">New edition</option>}
                      {archived && !data.editions.length && (
                        <option value="">No editions</option>
                      )}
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
                {locked &&
                  draft.segments.map((r, i) => (
                    <p key={i}>
                      {r.name} · {fields[r.field]} = {r.value}
                    </p>
                  ))}
                {!locked &&
                  draft.segments.map((rule, i) => (
                    <FieldGrid key={i}>
                      <Field label="Segment name">
                        <TextInput
                          value={rule.name}
                          onChange={(e) =>
                            updateRule(i, { name: e.target.value })
                          }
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
                          onChange={(e) =>
                            updateRule(i, { value: e.target.value })
                          }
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

              {(!archived || draft.id) && (
                <Section
                  title="Participants"
                  description={
                    frozen
                      ? "Membership is frozen. Contact details shown are from the current organisation list."
                      : "Select from this benchmark’s organisation list. Use Organisations to add or edit records."
                  }
                  actions={
                    !locked && (
                      <Toolbar>
                        <Button
                          onClick={() =>
                            edit({ included: rows.map((r) => r.id) })
                          }
                        >
                          Select all
                        </Button>
                        <Button onClick={() => edit({ included: [] })}>
                          Clear selection
                        </Button>
                      </Toolbar>
                    )
                  }
                >
                  <DataTable
                    rows={
                      locked
                        ? rows.filter((r) => stats.members.has(r.id))
                        : rows
                    }
                    selectable={!locked}
                    selected={draft.included}
                    onSelectedChange={(included) => edit({ included })}
                    getRowLabel={(r) => r.name}
                    empty="No organisations to show."
                    columns={[
                      ...columns,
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
                    ]}
                  />
                </Section>
              )}
            </>
          )}
          {tab === "Organisations" && (
            <Section
              title="Organisations"
              description="Edits apply across drafts. Select participants separately in each edition."
              actions={
                !archived && (
                  <>
                    <Button
                      disabled={busy || !data.directories.length}
                      onClick={() => show("copy")}
                    >
                      Copy from directory
                    </Button>
                    <Button
                      disabled={busy}
                      onClick={() => show("organisation")}
                    >
                      Add organisation
                    </Button>
                  </>
                )
              }
            >
              <DataTable
                rows={rows}
                empty="Add an organisation directly or copy entries from a directory."
                columns={[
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
                  ...(archived
                    ? []
                    : [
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
                      ]),
                ]}
              />
            </Section>
          )}
        </>
      )}
      {!busy &&
        (!data ||
          (tab === "Editions" && draft.id && (!archived || frozen))) && (
          <Methods
            archived={archived}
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
              : settings
                ? modal === "create"
                  ? "New benchmark"
                  : "Edit settings"
                : copying
                  ? modal === "duplicate"
                    ? "Duplicate benchmark"
                    : "Duplicate edition"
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
                    settings || copying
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
                maxLength: settings || copying ? 180 : 500,
              })}
              {copying ? (
                <>
                  {modal === "duplicate" && (
                    <>
                      <Field label="Copy contents">
                        <Select
                          value={form.scope}
                          onChange={(e) =>
                            setForm({ ...form, scope: e.target.value })
                          }
                        >
                          <option value="settings">Settings only</option>
                          <option value="organisations">
                            Settings and organisations
                          </option>
                          <option
                            value="edition"
                            disabled={!data.editions.length}
                          >
                            Settings, organisations and selected edition
                            configuration
                          </option>
                        </Select>
                      </Field>
                      {form.scope === "edition" && (
                        <Field label="Source edition">
                          <Select
                            value={form.edition_id}
                            onChange={(e) =>
                              setForm({ ...form, edition_id: e.target.value })
                            }
                          >
                            {data.editions.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      )}
                    </>
                  )}
                  <p>
                    Copies stay in this customer account. Edition copies use
                    current organisation records and carry over membership,
                    segments and the selected methodology. Research, evidence,
                    approvals and reports stay with the original.
                  </p>
                </>
              ) : settings ? (
                <>
                  <Field label="Purpose">
                    <Textarea
                      maxLength={2000}
                      value={form.purpose || ""}
                      onChange={(e) =>
                        setForm({ ...form, purpose: e.target.value })
                      }
                    />
                  </Field>
                  <Preferences form={form} change={setForm} />
                </>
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
                {copying
                  ? "Create copy"
                  : modal === "settings"
                    ? "Save settings"
                    : modal === "create"
                      ? "Create benchmark"
                      : "Save organisation"}
              </Button>
            </form>
          )}
        </Dialog>
      )}
    </PageLayout>
  );
}
