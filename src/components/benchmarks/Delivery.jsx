import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { supabase } from "../../lib/supabase.js";
import { recordAdminEvent } from "../../lib/adminEvents.js";
import {
  Button,
  Callout,
  Field,
  FieldGrid,
  PageLayout,
  Section,
  Select,
  TextInput,
  Textarea,
  Toolbar,
  useConfirm,
  useUnsavedGuard,
} from "../ui/index.js";

async function request(action, data = {}) {
  const { data: result, error } = await supabase.rpc("benchmark_delivery", {
    p_action: action,
    p_data: data,
  });
  if (error)
    throw new Error(
      error.code === "42501" ? "This report is unavailable." : error.message,
    );
  return result;
}
function reportText(b) {
  return [
    b.benchmark + " · " + b.edition,
    b.organisation + " · Version " + b.version,
    "Research started " +
      new Date(b.assessed).toLocaleDateString("en-GB") +
      " · Method v" +
      b.method,
    "Score " +
      b.score +
      "/100 · " +
      b.observed +
      " of " +
      b.total +
      " questions observed",
    ...(b.baseline
      ? [
          "Reference edition " +
            b.baseline.edition +
            " · aggregate v" +
            b.baseline.version,
        ]
      : []),
    "Recommendations",
    b.recommendations,
  ];
}
function Report({ body }) {
  return reportText(body).map((line, i) => <p key={i}>{line}</p>);
}
export function ParticipantReports() {
  const { user, initializing } = useAuth();
  if (initializing) return null;
  if (!user)
    return <Navigate replace to="/login?redirect=/benchmark-reports" />;
  return <Inbox key={user.id} user={user} />;
}
function Inbox({ user }) {
  const [rows, setRows] = useState(null),
    [body, show] = useState(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    request("mine")
      .then(setRows)
      .catch((e) => fail(e.message));
  }, []);
  async function read(action, row) {
    wait(true);
    fail("");
    show(null);
    try {
      const b = await request(action, { report: row.id, client: row.client });
      show(b);
      if (action === "download") {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([reportText(b).join("\n\n")], {
            type: "text/plain;charset=utf-8",
          }),
        );
        link.download = "benchmark-v" + b.version + ".txt";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <PageLayout head={{ title: "My benchmark reports" }}>
      <Section
        title="Private reports"
        description="To request access, give the benchmark manager your account ID and confirmed email address."
      >
        <p>Account ID {user.id}</p>
        {error && <Callout>{error}</Callout>}
        {rows?.length === 0 && <p>You have no active reports.</p>}
        {rows?.map((row) => (
          <Toolbar key={row.id}>
            <span>
              {row.client} · {row.benchmark} · {row.edition} · {row.name} · v
              {row.version}
            </span>
            <Button disabled={busy} onClick={() => read("open", row)}>
              Open report
            </Button>
            <Button disabled={busy} onClick={() => read("download", row)}>
              Download text
            </Button>
          </Toolbar>
        ))}
      </Section>
      {body && (
        <Section title="Individual report">
          <Report body={body} />
          <Button onClick={() => show(null)}>Close report</Button>
        </Section>
      )}
    </PageLayout>
  );
}

export function Delivery({
  archived,
  client,
  run,
  subject,
  purpose,
  log,
  baseline,
}) {
  const manager = !subject;
  const [data, set] = useState(null),
    [error, fail] = useState(""),
    [notice, notify] = useState(""),
    [busy, wait] = useState(false);
  const [form, update] = useState({}),
    [report, pick] = useState(""),
    [entrant, choose] = useState("");
  const confirm = useConfirm();
  const scope = { client, run, subject, purpose };
  const mode = manager ? "manage" : "versions";
  useUnsavedGuard(Object.values(form).some(Boolean));
  useEffect(() => {
    let live = true;
    request(mode, scope)
      .then((x) => {
        if (live) set(x);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [run, client, subject, purpose]);
  async function act(action, params, label, body) {
    if (!(await confirm({ title: label + "?", body, confirmLabel: label })))
      return;
    fail("");
    notify("");
    wait(true);
    try {
      const res = await request(action, { ...scope, ...params });
      const event = "delivery_" + action;
      if (log) log(event, { run_id: run });
      else
        recordAdminEvent(supabase, {
          eventType: "data_benchmark_" + event,
          source: "client_portal",
          clientId: client,
          meta: { run_id: run },
        });
      notify(
        action === "later"
          ? "Started. Reload the benchmark and select " +
              res.edition +
              " to manage this run."
          : "Saved.",
      );
      update({});
      choose("");
      if (action === "archive") pick("");
      set(await request(mode, scope));
    } catch (e) {
      fail(e.message);
      set(null);
      try {
        set(await request(mode, scope));
      } catch {}
    } finally {
      wait(false);
    }
  }
  function field(key, label, type = "text") {
    const props = {
      value: form[key] || "",
      onChange: (e) => update({ ...form, [key]: e.target.value }),
    };
    return (
      <Field label={label}>
        {type === "area" ? (
          <Textarea {...props} />
        ) : (
          <TextInput type={type} {...props} />
        )}
      </Field>
    );
  }
  const current = data?.versions?.[0],
    selected = data?.reports?.find((x) => x.id === report),
    org = data?.entrants?.find((x) => x.id === entrant);
  return (
    <Section
      title={manager ? "Private report access" : "Individual report"}
      description={
        manager
          ? "Verify the representative independently. Each grant covers one approved version."
          : "Only the organisation’s authorised representatives will receive this content. A second reviewer must approve it."
      }
    >
      {error && <Callout>{error}</Callout>}
      {notice && <Callout>{notice}</Callout>}
      {data && !manager && (
        <>
          {data.reference && (
            <>
              <p>
                Reference edition {data.reference.edition} · aggregate v
                {data.reference.version}
              </p>
              {data.reference.groups.map((g, i) => (
                <p key={i}>
                  {g.label} ·{" "}
                  {g.suppressed ||
                    "Mean " + g.mean + " across " + g.scored + " organisations"}
                </p>
              ))}
            </>
          )}
          {current && (
            <>
              <Report body={current.body} />
              <p>
                {current.archived
                  ? "Archived"
                  : current.approved
                    ? "Approved"
                    : !current.current
                      ? "Superseded by new findings"
                      : "Draft"}
              </p>
              {!archived &&
                !current.approved &&
                current.current &&
                current.independent && (
                  <Button
                    disabled={busy}
                    onClick={() =>
                      act(
                        "approve",
                        { report: current.id },
                        "Approve report",
                        "Approve this exact version for private delivery to this organisation.",
                      )
                    }
                  >
                    Approve report
                  </Button>
                )}
            </>
          )}
          {!archived && (
            <>
              {field(
                "recommendations",
                "Recommendations for the organisation",
                "area",
              )}
              <Button
                disabled={busy || !(form.recommendations?.trim().length >= 5)}
                onClick={() =>
                  act(
                    "compose",
                    form,
                    "Save individual draft",
                    "Check that the recommendations contain no other organisation’s data.",
                  )
                }
              >
                Save individual draft
              </Button>
            </>
          )}
        </>
      )}
      {data && manager && (
        <>
          {data.reports.length === 0 ? (
            <p>No approved individual reports yet.</p>
          ) : (
            <Field label="Approved version">
              <Select
                value={report}
                onChange={(e) => {
                  pick(e.target.value);
                  update({});
                }}
              >
                <option value="">Choose report</option>
                {data.reports.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} · v{x.version} · {x.id.slice(0, 8)}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {selected && (
            <>
              <p>
                Participant portal · {window.location.origin}/benchmark-reports
              </p>
              {selected.grants.map((g) => (
                <Toolbar key={g.id}>
                  <span>
                    {g.user} · expires{" "}
                    {new Date(g.expires).toLocaleDateString("en-GB")}
                  </span>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      act(
                        "revoke",
                        { report, grant: g.id },
                        "Revoke access",
                        "Future opens and downloads will be blocked.",
                      )
                    }
                  >
                    Revoke access
                  </Button>
                </Toolbar>
              ))}
              {!archived && (
                <>
                  <FieldGrid>
                    {field("user", "Representative account ID")}
                    {field("email", "Confirmed account email", "email")}
                    {field(
                      "verification",
                      "How did you verify their authority?",
                    )}
                    {field("expires", "Expiry date (00:00 UTC)", "date")}
                  </FieldGrid>
                  <Toolbar>
                    <Button
                      disabled={
                        busy ||
                        !form.user ||
                        !form.email ||
                        !form.verification ||
                        !form.expires
                      }
                      onClick={() =>
                        act(
                          "grant",
                          {
                            ...form,
                            user: form.user.trim(),
                            report,
                            expires: form.expires + "T00:00:00Z",
                          },
                          "Grant access",
                          form.email +
                            " will receive " +
                            selected.name +
                            " v" +
                            selected.version +
                            " until " +
                            form.expires +
                            ".",
                        )
                      }
                    >
                      Grant access
                    </Button>
                    <Button
                      disabled={busy}
                      onClick={() =>
                        act(
                          "archive",
                          { report },
                          "Archive report",
                          "Revoke all access to this version and retain its history.",
                        )
                      }
                    >
                      Archive report
                    </Button>
                  </Toolbar>
                </>
              )}
            </>
          )}
          {!archived && baseline && data.cost > 0 && (
            <>
              <Field label="Later assessment">
                <Select
                  value={entrant}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">Choose a direct entrant</option>
                  {data.entrants.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} · {o.website}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button
                disabled={busy || !org}
                onClick={() =>
                  act(
                    "later",
                    {
                      subject: entrant,
                      revision: org.revision,
                      cost: data.cost,
                      baseline: baseline.id,
                    },
                    "Start paid assessment",
                    "Run the original method for " +
                      org.name +
                      " against aggregate v" +
                      baseline.version +
                      " with a separate £" +
                      (data.cost / 100).toFixed(2) +
                      " cap.",
                  )
                }
              >
                Start paid assessment · £{(data.cost / 100).toFixed(2)}
              </Button>
            </>
          )}
        </>
      )}
    </Section>
  );
}
