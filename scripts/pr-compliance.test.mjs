import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { check, labels, validKnowledge } from "./pr-compliance.mjs";

const template = readFileSync(
  new URL("../.github/pull_request_template.md", import.meta.url),
  "utf8",
);
const body = (answers = {}) =>
  labels
    .map(
      (label) =>
        "- [x] " +
        label +
        " — " +
        (answers[label] ?? "N/A — documentation changes only"),
    )
    .join("\n");
const files = (...paths) => paths.map((file) => ({ file, status: "A" }));
const log = "docs/DEPLOYMENTS.md";
const evidence = {
  Deployment: "Added a release entry",
  Tests: "Verified the existing workflow with two accounts",
};
const sql = "supabase/migrations/20261227120000_example.sql";
const rollback = sql
  .replace("/2026", "/_2026")
  .replace(".sql", ".rollback.sql");

test("the actual template requires all rows and useful explanations", () => {
  const complete = template
    .replaceAll("[ ]", "[x]")
    .replace(/<[^<>\n]+>/g, "N/A — documentation changes only");
  assert.equal(check(template, []).errors.length, labels.length);
  assert.equal(
    check(template.replaceAll("[ ]", "[x]"), []).errors.length,
    labels.length,
  );
  assert.deepEqual(check(complete, files("docs/README.md")).errors, []);
  for (const invalid of [
    "",
    body() + "\n" + body(),
    body({ Tests: "N/A" }),
    "<!--\n" + body() + "\n-->",
  ]) {
    assert.ok(check(invalid, []).errors.length);
  }
});

test("functional changes need the log and test evidence, including deletions", () => {
  const change = [{ status: "D", file: "src/pages/admin/Legacy.jsx" }];
  const result = check(body(), change);
  assert.ok(result.errors.some((e) => e.startsWith("Deployment")));
  assert.ok(result.errors.some((e) => e.startsWith("Tests")));
  const verified = check(body({ ...evidence, "Pip knowledge": "Removed obsolete steps" }),
    [...change, ...files(log, "src/knowledge/pip/legacy.json")]);
  assert.deepEqual(verified.errors, []);
  assert.ok(verified.flags.some((e) => e.startsWith("User guide")));
  assert.ok(verified.flags.some((e) => e.startsWith("Events")));
  assert.ok(
    check(body(evidence), [...change, { file: log, status: "D" }]).errors
      .length,
  );
});

test("documentation claims must match the actual diff", () => {
  for (const [label, path] of Object.entries({
    Features: "FEATURES",
    "User guide": "USER_GUIDE",
    Architecture: "FRONTEND_ARCHITECTURE",
    Privacy: "DATA_AND_PRIVACY",
  })) {
    const pr = body({ [label]: "Updated the relevant section" });
    assert.ok(check(pr, []).errors.length);
    assert.deepEqual(check(pr, files("docs/" + path + ".md")).errors, []);
  }
});

test("provider, routing and permission changes trigger targeted checks", () => {
  const changes = files(
    log,
    "src/App.jsx",
    "supabase/functions/_shared/ai/adapters/example.ts",
    "src/lib/auth.js",
  );
  const result = check(body(evidence), changes);
  for (const label of ["Privacy", "Architecture", "Features"])
    assert.ok(result.flags.some((f) => f.startsWith(label)));
  assert.ok(result.errors.some((e) => e.startsWith("Security")));
});

test("a new migration requires its exact new rollback and security review", () => {
  const pr = body({
    ...evidence,
    Database: "Dry run and rollback rehearsed",
    Security: "Cross-tenant tests passed",
  });
  const changes = files(sql, log);
  for (const extra of [
    [],
    files(rollback.replace("example", "other")),
    [{ file: rollback, status: "M" }],
    [{ file: rollback, status: "A", nonempty: false }],
  ]) {
    assert.ok(
      check(pr, [...changes, ...extra]).errors.includes(
        "Missing new rollback: " + rollback,
      ),
    );
  }
  assert.deepEqual(check(pr, files(sql, rollback, log)).errors, []);
  assert.ok(
    check(body(evidence), files(sql, rollback, log)).errors.some((e) =>
      e.startsWith("Database"),
    ),
  );
  assert.ok(check(pr, files("supabase/migrations/bad.sql", log)).errors.length);
});

test("CLI reads git history and rejects comment-only rollbacks", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "pr-policy-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      "git",
      [
        "-c",
        "user.name=Test",
        "-c",
        "user.email=test@example.org",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd: dir },
    );
  git("init", "-q");
  git("commit", "--allow-empty", "-qm", "base");
  const base = git("rev-parse", "HEAD").toString().trim();
  mkdirSync(join(dir, "supabase/migrations"), { recursive: true });
  mkdirSync(join(dir, "docs"));
  writeFileSync(join(dir, log), "Deployment entry");
  writeFileSync(join(dir, sql), "select 1;");
  writeFileSync(join(dir, rollback), "-- pending\n/* TODO */");
  writeFileSync(join(dir, "a file.md"), "test");
  git("add", ".");
  git("commit", "-qm", "change");
  const event = join(dir, "event.json");
  writeFileSync(
    event,
    JSON.stringify({
      pull_request: {
        body: body({
          ...evidence,
          Database: "Rehearsed rollback",
          Security: "Checked tenant isolation",
        }),
      },
    }),
  );
  const run = () =>
    execFileSync(
      process.execPath,
      [
        fileURLToPath(new URL("./pr-compliance.mjs", import.meta.url)),
        base,
        "HEAD",
      ],
      {
        cwd: dir,
        env: { ...process.env, GITHUB_EVENT_PATH: event },
        stdio: "pipe",
      },
    );
  assert.throws(run, /Missing new rollback/);
  writeFileSync(join(dir, rollback), "select 2;");
  git("commit", "-qam", "supply rollback");
  assert.match(run().toString(), /Checked 4 changed paths/);
});

test("tests and explanatory docs alone do not require deployment", () => {
  assert.deepEqual(
    check(
      body(),
      files(
        "src/lib/flags.test.js",
        "supabase/functions/example_test.ts",
        "supabase/tests/access.sql",
        "docs/FEATURES.md",
      ),
    ).errors,
    [],
  );
  assert.ok(check(body(), files(".github/workflows/ci.yml")).errors.length);
  assert.ok(
    check(body(), [{ file: sql, status: "M" }]).errors.some((e) =>
      e.startsWith("Database"),
    ),
  );
});

test("changing an unrelated test cannot substitute for a missing log", () => {
  const pr = body({ ...evidence, Tests: "src/feature.test.js" });
  const changes = files("src/feature.js", "src/feature.test.js");
  assert.ok(check(pr, changes).errors.some((e) => e.startsWith("Deployment")));
  assert.deepEqual(check(pr, [...changes, ...files(log)]).errors, []);
  assert.ok(
    check(pr, [
      ...files(log, "src/feature.js"),
      { file: "src/feature.test.js", status: "A", nonempty: false },
    ]).errors.length,
  );
});

test("UI scanner distinguishes text symbols from emoji on Linux and macOS", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ui-policy-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const sub of [
    "scripts",
    "src/pages/admin",
    "src/pages/client",
    "src/components",
  ]) {
    mkdirSync(join(dir, sub), { recursive: true });
  }
  writeFileSync(
    join(dir, "scripts/check-ui.sh"),
    readFileSync(new URL("./check-ui.sh", import.meta.url)),
  );
  const file = join(dir, "src/components/Example.jsx");
  const run = () =>
    execFileSync("bash", ["scripts/check-ui.sh"], { cwd: dir, stdio: "pipe" });
  writeFileSync(file, "<span>⌘J ✓</span>");
  assert.match(run().toString(), /All UI checks passed/);
  for (const glyph of ["🌍", "⚠️"]) {
    writeFileSync(file, "<span>" + glyph + "</span>");
    assert.throws(
      run,
      (e) =>
        e.status === 1 && e.stdout.toString().includes("FAIL  emoji in UI"),
    );
  }
});

test("Pip evidence and a real knowledge update are both required for user-facing changes", () => {
  const file = "src/knowledge/pip/directory-branding.json";
  const pr = body({ ...evidence, "Pip knowledge": "Updated the header topic" });
  for (const paths of [
    ["src/components/Editor.jsx"], ["src/config/navConfig.js"],
    ["src/lib/settings.js", "docs/USER_GUIDE.md"],
  ]) {
    const changes = files(log, ...paths);
    const pipErrors = (text, extra) => check(text, [...changes, ...extra]).errors.filter(e => e.startsWith("Pip knowledge"));
    assert.ok(pipErrors(body(evidence), files(file)).length);
    assert.ok(pipErrors(pr, []).length);
    assert.ok(pipErrors(pr, files("src/components/assistant/productHelp.test.js")).length);
    assert.ok(pipErrors(pr, [{ file, status: "D" }]).length);
    assert.ok(pipErrors(pr, [{ file, status: "M", nonempty: false }]).length);
    assert.deepEqual(pipErrors(pr, files(file)), []);
  }
  assert.deepEqual(check(body(evidence), files(log, "scripts/internal.mjs")).errors, []);
  assert.ok(check(pr, files("docs/README.md")).errors.length);
});

test("Pip knowledge files need unique, usable topics", () => {
  const actual = readFileSync(new URL("../src/knowledge/pip/directory-branding.json", import.meta.url), "utf8");
  assert.equal(validKnowledge(actual), true);
  const [topic] = JSON.parse(actual);
  for (const content of ["", "[]", "{}", "[null]", JSON.stringify([topic, topic]),
    ...["terms", "links", "text", "reply", "id"].map(key => JSON.stringify([{ ...topic, [key]: " " }]))]) {
    assert.equal(validKnowledge(content), false);
  }
});
