import ResearchLibrary from "./ResearchLibrary.jsx";
import Execution from "./Execution.jsx";
import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { recordAdminEvent } from "../../lib/adminEvents.js";
import { useAuth } from "../../hooks/useAuth.js";
import {
  Button,
  Callout,
  DataTable,
  Field,
  FieldGrid,
  Section,
  Select,
  SettingRow,
  Switch,
} from "../ui/index.js";

const version = (d) => d.name + " · v" + d.version;
async function request(client, action, data = {}) {
  const { data: value, error } = await supabase.rpc("benchmark_methods", {
    p_client: client,
    p_action: action,
    p_data: data,
  });
  if (error) throw error;
  return value;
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

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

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
  async function changeAuthor(data) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await request(client, "author", data);
      log("author_changed", {
        target_user_id: data.user,
        enabled: data.enabled,
      });
      setLibrary(await request(client, "library"));
      setNote("Author access updated.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!library) return error ? <Callout tone="danger">{error}</Callout> : null;
  const methods = library.items.filter(
    (d) => d.published && d.kind === "method",
  );
  return (
    <>
      {error && <Callout tone="danger">{error}</Callout>}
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
          <ResearchLibrary client={client} log={log} legacy={library.items} />
          {library.manager && library.team.length > 0 && (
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
                        changeAuthor({ user: m.id, enabled })
                      }
                    />
                  }
                />
              ))}
            </Section>
          )}
        </>
      )}
    </>
  );
}
