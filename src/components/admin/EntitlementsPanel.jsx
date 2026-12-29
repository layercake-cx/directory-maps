import { accessError, usageLabel } from "./accessUsage.js";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Callout, DataTable, Dialog, Field, Pill, Section, Select, Skeleton, TextInput } from "../ui/index.js";
import { supabase } from "../../lib/supabase";
import { recordAdminEvent } from "../../lib/adminEvents.js";
import { affected, loadAccess, saveAccess, usage } from "./accessData.js";
import { betaInheritors, betaValue, planBetaRow, display, effective, field, labels, limitValid, planValue, rollout } from "./accessModel.js";

const groups = [
  ["Maps and listings", ["max_maps", "data_rows", "directory_pages", "custom_domain"]],
  ["Team and communication", ["seats", "messaging"]],
  ["Directories", ["claims"]],
];
const name = f => labels[f.key] || f.name;
const defaultRow = (data, plan, f) => data.defaults.find(r => r.plan_key === plan.key && r.feature_id === f.id);
const exception = (data, f) => data.overrides.find(r => r.feature_id === f.id);
const base = (data, plan, f) => planValue(f, plan, defaultRow(data, plan, f));
const valueFor = (data, plan, f) => effective(f, base(data, plan, f), exception(data, f));
const grant = (data, flag) => data.grants.find(o => o.flag_key === flag.key);

function EditAccess({ data, usageCounts, edit, onClose, onSave }) {
  const { feature, plan, flag, row } = edit;
  const assignment = !feature && !flag;
  const numeric = feature?.entitlement_type === "volume";
  const current = assignment ? data.clients[0].plan_key : plan && !flag ? base(data, plan, feature)
    : row?.[flag ? "enabled" : field(feature)];
  const [mode, setMode] = useState(typeof current === "number" ? "finite" : String(current));
  const [limit, setLimit] = useState(typeof current === "number" ? String(current) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const value = assignment ? mode : mode === "finite" ? Number(limit)
    : mode === "undefined" ? undefined : mode === "null" ? null : mode === "true";
  const invalid = mode === "finite" && !limitValid(limit);
  const customers = plan && (flag ? betaInheritors(data, plan, flag) : affected(data, plan, feature));
  const [counts, setCounts] = useState(null);
  const [usageError, setUsageError] = useState(false);
  useEffect(() => {
    if (!plan || !numeric) return;
    let active = true;
    async function previewUsage() {
      const result = {};
      for (const customer of customers) {
        if (!active) return;
        const counts = await usage(customer.id);
        if (counts[feature.key] == null || (feature.key === "seats" && counts.pending == null)) {
          throw new Error("Usage unavailable");
        }
        result[customer.id] = counts;
      }
      if (active) setCounts(result);
    }
    previewUsage().catch(() => { if (active) setUsageError(true); });
    return () => { active = false; };
  }, [data, edit]);
  const title = assignment ? "Change plan" : flag ? rollout[flag.key]?.[0] || flag.key : name(feature);
  const next = assignment && data.plans.find(p => p.key === value);
  const overLimit = assignment && data.features.filter(f => {
    const after = valueFor(data, next, f);
    return typeof after === "number" && after < usageCounts?.[f.key];
  });
  const used = numeric && !plan ? usageCounts?.[feature.key] : undefined;
  const assigned = data.plans.find(p => p.key === data.clients[0]?.plan_key);
  const proposed = value !== undefined ? value : plan ? flag.default_enabled
    : flag ? betaValue(data, assigned, flag) : base(data, assigned, feature);
  async function save() {
    setBusy(true);
    try { await onSave(value); }
    catch (e) { setError(e?.message?.trim() || "Could not save settings. Please retry."); setBusy(false); }
  }
  return <Dialog title={title} onClose={() => !busy && onClose()} footer={<>
    <Button disabled={busy} onClick={onClose}>Cancel</Button>
    <Button variant="primary" loading={busy} disabled={invalid || current === value || (numeric && plan && !counts)} onClick={save}>Save changes</Button>
  </>}>
    {error && <Callout tone="danger">{error}</Callout>}
    <Field label={assignment ? "Plan" : plan ? plan.name + " default" : "Customer override"}>
      <Select value={mode} disabled={busy} onChange={e => setMode(e.target.value)}>
        {assignment ? data.plans.map(p => <option key={p.key} value={p.key}>{p.name}</option>) : <>
          {(!plan || flag) && <option value="undefined">Inherit {plan ? "platform" : "plan"} default</option>}
          {numeric ? <><option value="finite">Set limit</option><option value="null">Unlimited</option></>
            : <><option value="true">Allow</option><option value="false">Deny</option></>}
        </>}
      </Select>
    </Field>
    {mode === "finite" && <Field label="Limit" error={invalid ? "Enter a whole number between 0 and 2,147,483,647." : undefined}>
      <TextInput type="number" min="0" step="1" value={limit} disabled={busy} onChange={e => setLimit(e.target.value)} />
    </Field>}
    {assignment ? <>
      <p>Customer overrides stay in place. Review inherited features, limits and beta settings below.</p>
      {overLimit.length > 0 && <Callout tone="warn">Usage exceeds the proposed limit for {overLimit.map(name).join(", ")}. New additions may be blocked.</Callout>}
      <DataTable caption="Plan change preview" rows={data.features} columns={[
        { key: "name", label: "Feature", render: name },
        { key: "before", label: "Now", render: f => display(valueFor(data, data.plans.find(p => p.key === current), f)) },
        { key: "after", label: "After", render: f => display(valueFor(data, next, f)) },
      ]} />
      <DataTable caption="Beta change preview" rows={data.flags} getRowId={f => f.key} columns={[
        { key: "key", label: "Beta access", render: f => rollout[f.key]?.[0] || f.key },
        { key: "before", label: "Now", render: f => display(betaValue(data, assigned, f, data.clients[0].id)) },
        { key: "after", label: "After", render: f => display(betaValue(data, next, f, data.clients[0].id)) },
      ]} />
    </> : <>
      {!invalid && <p>{plan ? "Plan default" : "New setting"} · {display(proposed)}</p>}
      {feature?.kill_switch_enabled && <Callout tone="warn">The platform suspension takes priority over this setting.</Callout>}
      {plan && numeric && !counts && <p>{usageError ? "Could not check usage. Cancel and retry." : "Checking usage…"}</p>}
      {plan && <Callout tone="warn">Saving changes this default immediately for {customers.length} inheriting customers, including archived accounts. Customer overrides stay in place.
        {customers.length > 0 && <ul>{customers.map(c => <li key={c.id}>{c.name}{!c.is_active && " (archived)"}
          {counts && <> · {counts[c.id][feature.key]} used
            {feature.key === "seats" && counts[c.id].pending > 0 && <> + {counts[c.id].pending} pending</>}
            {value != null && counts[c.id][feature.key] > value && <strong> · over proposed limit</strong>}
          </>}
        </li>)}</ul>}
      </Callout>}
      {used != null && proposed != null && proposed < used && <Callout tone="warn">Current usage ({used}) exceeds this limit. New additions may be blocked.</Callout>}
      {flag && <p>{rollout[flag.key]?.[1]} Changing access can affect future operations.</p>}
    </>}
  </Dialog>;
}

export default function EntitlementsPanel({ clientId, onChange }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(null);
  const [used, setUsed] = useState(null);
  const [revision, setRevision] = useState(0);
  const refresh = () => { setData(null); setUsed(null); setError(""); setRevision(n => n + 1); };
  useEffect(() => {
    let active = true;
    if (clientId) {
      usage(clientId).then(result => { if (active) setUsed(result); });
    }
    loadAccess(clientId).then(result => { if (active) setData(result); })
      .catch(e => { if (active) setError(accessError(e)); });
    return () => { active = false; };
  }, [clientId, revision]);
  if (error) return <Callout tone="danger">{error} <Button onClick={refresh}>Retry</Button></Callout>;
  if (!data) return <Skeleton variant="form" label="Loading entitlements" />;
  const { plans, clients, features, flags, resolved } = data;
  const selected = clientId && plans.find(p => p.key === clients[0].plan_key);

  async function save(value) {
    const { feature, plan, flag } = edit;
    const { data: session } = await supabase.auth.getSession();
    const meta = { actor_user_id: session.session?.user.id, actor_contact_id: null, actor_role: "admin", actor_admin_scope: "platform_admin" };
    const type = flag ? (plan ? "entitlements_plan_beta_updated" : "ops_feature_flag_changed") : plan ? "entitlements_plan_default_updated"
      : !feature ? "entitlements_plan_changed" : value === undefined ? "entitlements_override_cleared" : "entitlements_override_set";
    if (flag) Object.assign(meta, { flag: flag.key, enabled: value ?? null, inherited: value === undefined });
    else if (!feature) Object.assign(meta, { from_plan_key: selected.key, to_plan_key: value });
    else Object.assign(meta, { feature_key: feature.key, entitlement_type: feature.entitlement_type, [field(feature)]: value });
    if (plan && flag) Object.assign(meta, {
      plan_key: plan.key, previous: edit.row?.enabled ?? null, affected_count: betaInheritors(data, plan, flag).length,
    });
    else if (plan) Object.assign(meta, { plan_key: plan.key, previous: base(data, plan, feature), affected_count: affected(data, plan, feature).length });
    await saveAccess(clientId, data, edit, value);
    recordAdminEvent(supabase, { eventType: type, clientId, source: "admin_dashboard", meta: { ...meta, client_id: clientId ?? null } });
    setEdit(null);
    refresh();
    onChange?.();
  }

  const columns = [
    { key: "name", label: "Feature or limit", render: f => <>{name(f)} {f.kill_switch_enabled && <Pill>Suspended</Pill>}</> },
    ...(selected ? [
      { key: "plan", label: "Plan", render: f => display(base(data, selected, f)) },
      { key: "override", label: "Override", render: f => display(exception(data, f)?.[field(f)]) },
      { key: "effective", label: "Commercial access", render: f => {
        const actual = valueFor(data, selected, f);
        const rpc = resolved[f.key][field(f) === "bool_value" ? "enabled" : "limit"];
        const beta = flags.find(flag => flag.key === f.key);
        const gated = beta && !betaValue(data, selected, beta, clientId);
        return <><strong>{display(actual)}</strong>
          {actual === true && gated && f.key === "directory_pages" && <div>Generation blocked by beta setting</div>}
          {actual === true && gated && f.key === "custom_domain" && <div>Domains hidden in portal</div>}
          {typeof actual === "number" && used?.[f.key] > actual && <div>Over limit</div>}{rpc !== actual && <div>Portal reports {display(rpc)}</div>}</>;
      } },
      { key: "used", label: "Used", render: f => usageLabel(used, f.key) },
      { key: "edit", label: "", render: f => <Button size="sm" aria-label={"Edit " + name(f)} onClick={() => setEdit({ feature: f, row: exception(data, f) })}>Edit</Button> },
    ] : plans.map(plan => ({
      key: plan.key, label: plan.name, render: f => {
        const value = display(base(data, plan, f));
        return plan.is_founder_tier ? value : <Button size="sm" aria-label={plan.name + " · " + name(f) + " · " + value}
          onClick={() => setEdit({ feature: f, plan, row: defaultRow(data, plan, f) })}>{value}</Button>;
      },
    }))),
  ];
  return <>
    <Section title={selected ? selected.name : "Plan defaults"}
      description={selected ? "Commercial access includes overrides and emergency suspensions. Check beta access below. Counts include archived maps." :
        "Select a value to review and edit it. Founding Partner automatically includes every commercial feature with unlimited usage. Set beta access for each plan below."}
      actions={<><Button onClick={refresh}>Refresh</Button>{selected && <>
        <Button as={Link} to="/admin/plans">Compare plans</Button>
        <Button variant="primary" onClick={() => setEdit({})}>Change plan</Button>
      </>}</>}>
      {!selected && plans.map(p => <Pill key={p.key}>{p.name} · {clients.filter(c => c.plan_key === p.key).length} customers</Pill>)}
    </Section>
    {selected && used && Object.values(used).includes(null) && (
      <Callout tone="warn">Some usage counts are unavailable. Refresh to retry. Plan and beta settings are still available.</Callout>
    )}
    {groups.map(([title, keys]) => <Section key={title} title={title} flush>
      <DataTable caption={title} columns={columns} rows={keys.map(key => features.find(f => f.key === key)).filter(Boolean)} />
    </Section>)}
    {!selected && <Section title="Beta access" description="Select a value to allow, deny or inherit the platform default. Customer overrides take priority. Commercial requirements and individual permissions still apply." flush>
      <DataTable caption="Plan beta access" rows={flags} getRowId={f => f.key} columns={[
        { key: "key", label: "Feature", render: f => <><strong>{rollout[f.key]?.[0] || f.key}</strong><div>{rollout[f.key]?.[1]}</div></> },
        { key: "default", label: "Platform", render: f => display(f.default_enabled) },
        ...plans.map(plan => ({
          key: plan.key, label: plan.name, render: flag => {
            const row = planBetaRow(data, plan, flag);
            const label = display(row?.enabled ?? flag.default_enabled) + (row ? "" : " · inherited");
            return <Button size="sm" aria-label={plan.name + " · beta " + flag.key + " · " + label}
              onClick={() => setEdit({ plan, flag, row })}>{label}</Button>;
          },
        })),
      ]} />
    </Section>}
    {selected && <Section title="Beta access" description="Organisation settings for ordinary customers. Staff visibility, user permissions and commercial requirements can differ." flush>
      <DataTable caption="Beta access" rows={flags} getRowId={f => f.key} columns={[
        { key: "key", label: "Feature", render: f => <><strong>{rollout[f.key]?.[0] || f.key}</strong><div>{rollout[f.key]?.[1]}</div></> },
        { key: "default", label: "Plan", render: f => display(betaValue(data, selected, f)) },
        { key: "override", label: "Override", render: f => display(grant(data, f)?.enabled) },
        { key: "result", label: "Customer flag", render: f => display(betaValue(data, selected, f, clientId)) },
        { key: "edit", label: "", render: f => <Button size="sm" aria-label={"Edit beta " + f.key} onClick={() => setEdit({ flag: f, row: grant(data, f) })}>Edit</Button> },
      ]} />
    </Section>}
    {edit && <EditAccess data={data} usageCounts={used} edit={edit} onClose={() => setEdit(null)} onSave={save} />}
  </>;
}
