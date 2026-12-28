import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import {
  Button,
  Callout,
  DataTable,
  Dialog,
  Field,
  FieldGrid,
  Section,
  Select,
  Textarea,
  TextInput,
  Toolbar,
  useConfirm,
} from "../ui/index.js";
import { resourceKinds, readMarkdown } from "./markdown.js";

async function request(client, action, data = {}) {
  const { data: result, error } = await supabase.rpc("benchmark_library", {
    p_client: client,
    p_action: action,
    p_data: data,
  });
  if (error) throw error;
  return result;
}
function download({ markdown, filename }) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
  );
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
const date = (value) => new Date(value).toLocaleString("en-GB");
function Upload({ base, close, submit, busy, error }) {
  const [kind, setKind] = useState(base?.kind || "research");
  const [name, setName] = useState(base?.name || "");
  const [description, setDescription] = useState(base?.description || "");
  const [file, setFile] = useState(null);
  return (
    <Dialog
      title={base ? "Upload new version" : "Upload resource"}
      onClose={close}
      footer={
        <Button
          loading={busy}
          variant="primary"
          disabled={!file || !name.trim()}
          onClick={() =>
            submit(
              {
                resource_id: base?.resource_id,
                base: base?.id,
                kind,
                name: name.trim(),
                description: description.trim(),
              },
              file,
            )
          }
        >
          Upload
        </Button>
      }
    >
      {error && <Callout tone="danger">{error}</Callout>}
      <FieldGrid>
        <Field label="Resource type">
          <Select
            disabled={!!base || busy}
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            {Object.entries(resourceKinds).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Name">
          <TextInput
            disabled={busy}
            maxLength={180}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
      </FieldGrid>
      <Field label="Description">
        <Textarea
          disabled={busy}
          maxLength={2000}
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <Field
        label="Markdown file"
        hint="One UTF-8 .md file, up to 256 KiB. Include all references in this file."
      >
        <TextInput
          type="file"
          disabled={busy}
          accept=".md"
          onChange={(e) => setFile(e.target.files[0])}
        />
      </Field>
      {kind === "research" && (
        <Callout>
          Include a <strong>## Expected output</strong> heading, then describe
          the structured fields and repeatable records the skill should return.
        </Callout>
      )}
      <p>
        Uploading makes this version available to authorised authors in this
        customer account. Previous versions stay unchanged.
      </p>
    </Dialog>
  );
}

export default function ResearchLibrary({ client, log, legacy }) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [modal, setModal] = useState(null);
  const [history, setHistory] = useState([]);
  const [preview, setPreview] = useState(null);
  const confirm = useConfirm();
  useEffect(() => {
    let active = true;
    request(client, "list")
      .then((rows) => {
        if (active) setItems(rows);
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
  }, [client]);
  const open = (mode, row) => {
    setError("");
    setNote("");
    setModal({ mode, row });
  };
  const close = () => {
    if (!busy) {
      setModal(null);
      setError("");
      setHistory([]);
      setPreview(null);
    }
  };
  async function view(row, loadHistory = false) {
    setBusy(true);
    setError("");
    try {
      const data = await request(client, "read", { id: row.id });
      if (loadHistory) {
        setHistory(
          await request(client, "history", { resource_id: row.resource_id }),
        );
        open("view", row);
      }
      setPreview({ ...row, ...data });
      log("resource_viewed", {
        record_id: row.id,
        kind: row.kind,
        version: row.version,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function change(action, params, file) {
    setError("");
    setNote("");
    setBusy(true);
    const meta = { resource_id: params.resource_id, kind: params.kind };
    log("resource_" + action + "_requested", meta);
    try {
      const payload = file
        ? {
            ...params,
            filename: file.name,
            markdown: await readMarkdown(file, params.kind),
          }
        : params;
      const result = await request(client, action, payload);
      log("resource_" + action + "_completed", {
        ...meta,
        resource_id: result.resource_id,
        record_id: result.id,
        version: result.version,
      });
      setModal(null);
      setHistory([]);
      setPreview(null);
      setNote(
        action === "upload"
          ? "Uploaded version " + result.version + "."
          : action === "archive"
            ? "Resource archived."
            : "Resource restored.",
      );
      try {
        setItems(await request(client, "list"));
      } catch {
        setError("Change saved. Reload the library to see it.");
      }
    } catch (e) {
      setError(e.message);
      log("resource_" + action + "_failed", {
        ...meta,
        error: e.code || "invalid_upload_or_request",
      });
    } finally {
      setBusy(false);
    }
  }
  async function lifecycle(row) {
    const action = row.archived ? "restore" : "archive";
    if (
      await confirm({
        title: row.archived ? "Restore resource?" : "Archive resource?",
        body: row.name + " · All versions remain available for reference.",
        confirmLabel: row.archived ? "Restore" : "Archive",
      })
    )
      change(action, {
        resource_id: row.resource_id,
        base: row.id,
        kind: row.kind,
      });
  }
  const issue = error && <Callout tone="danger">{error}</Callout>;
  return (
    <>
      <Section
        title="Research library"
        description="Upload complete Markdown files. Edition sequencing and execution for these uploads will follow separately."
        actions={
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => open("upload")}
          >
            Upload resource
          </Button>
        }
      >
        {!modal && issue}
        {note && <Callout>{note}</Callout>}
        <DataTable
          loading={busy}
          rows={items}
          empty="Upload a methodology, research skill or report writing skill."
          columns={[
            {
              key: "name",
              label: "Name",
              render: (r) => (
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => view(r, true)}
                >
                  {r.name}
                </Button>
              ),
            },
            {
              key: "kind",
              label: "Type",
              render: (r) => resourceKinds[r.kind],
            },
            { key: "version", label: "Latest", render: (r) => "v" + r.version },
            {
              key: "uploaded_at",
              label: "Uploaded",
              render: (r) => date(r.uploaded_at),
            },
            {
              key: "archived",
              label: "Status",
              render: (r) => (r.archived ? "Archived" : "Active"),
            },
            {
              key: "actions",
              label: "Actions",
              render: (r) => (
                <Toolbar>
                  {!r.archived && (
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => open("upload", r)}
                    >
                      Upload new version
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => lifecycle(r)}
                  >
                    {r.archived ? "Restore" : "Archive"}
                  </Button>
                </Toolbar>
              ),
            },
          ]}
        />
      </Section>
      {modal?.mode === "upload" && (
        <Upload
          base={modal.row}
          submit={(params, file) => change("upload", params, file)}
          close={close}
          busy={busy}
          error={error}
        />
      )}
      {modal?.mode === "view" && preview && (
        <Dialog
          wide
          title={preview.name}
          onClose={close}
          footer={
            <Button
              disabled={busy}
              onClick={() => {
                download(preview);
                log("resource_downloaded", {
                  record_id: preview.id,
                  kind: preview.kind,
                  version: preview.version,
                });
              }}
            >
              Download Markdown
            </Button>
          }
        >
          {issue}
          <Field label="Version history">
            <Select
              disabled={busy}
              value={preview.id}
              onChange={(e) =>
                view(history.find((r) => r.id === e.target.value))
              }
            >
              {history.map((r) => (
                <option key={r.id} value={r.id}>
                  v{r.version} · {date(r.uploaded_at)} · {r.uploader}
                </option>
              ))}
            </Select>
          </Field>
          <p>
            {resourceKinds[preview.kind]} · {preview.filename}
          </p>
          {preview.description && <p>{preview.description}</p>}
          <Field label="Markdown preview">
            <Textarea readOnly rows={16} value={preview.markdown} />
          </Field>
        </Dialog>
      )}
      {!!legacy.length && (
        <Section
          title="Previous definitions"
          description="Existing structured skills and methodologies remain read-only. Published methodologies still work in Editions."
        >
          <DataTable
            rows={legacy}
            columns={[
              { key: "name", label: "Name" },
              {
                key: "kind",
                label: "Type",
                render: (r) => (r.kind === "method" ? "Methodology" : "Skill"),
              },
              {
                key: "version",
                label: "Version",
                render: (r) =>
                  (r.published ? "Published" : "Personal draft") +
                  " v" +
                  r.version,
              },
              {
                key: "view",
                label: "Details",
                render: (r) => (
                  <Button disabled={busy} onClick={() => open("legacy", r)}>
                    View definition
                  </Button>
                ),
              },
            ]}
          />
        </Section>
      )}
      {modal?.mode === "legacy" && (
        <Dialog wide title={modal.row.name} onClose={close}>
          <Field label="Original definition">
            <Textarea
              readOnly
              rows={18}
              value={JSON.stringify(modal.row.body, null, 2)}
            />
          </Field>
        </Dialog>
      )}
    </>
  );
}
