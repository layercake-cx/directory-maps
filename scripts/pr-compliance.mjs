import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const labels = [
  "Features",
  "User guide",
  "Pip knowledge",
  "Architecture",
  "Privacy",
  "Deployment",
  "Database",
  "Security",
  "Events",
  "Tests",
];
const testFile = /(^|\/)(tests?|__tests__)\/|[._](test|spec)\.[cm]?[jt]sx?$/;
const migrations = "supabase/migrations/";
const knowledgeFile = /^src\/knowledge\/pip\/[a-z0-9-]+\.json$/;
const docs = {
  "Pip knowledge": knowledgeFile,
  Features: /^docs\/FEATURES\.md$/,
  "User guide": /^docs\/USER_GUIDE\.md$/,
  Architecture:
    /^docs\/(?:.*(?:ARCHITECTURE|DESIGN)|DATABASE_MIGRATIONS|PR_COMPLIANCE|design\/.+)\.md$/,
  Privacy: /^docs\/DATA_AND_PRIVACY\.md$/,
  Deployment: /^docs\/DEPLOYMENTS\.md$/,
};

export function check(body, changes) {
  const errors = [];
  const evidence = new Map();
  const lines = body.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/);
  for (const label of labels) {
    const rows = lines.filter((line) =>
      new RegExp("^- \\[[ xX]\\] " + label + " —").test(line),
    );
    const value = rows[0]?.split(" — ").slice(1).join(" — ").trim() || "";
    if (
      rows.length !== 1 ||
      !/^- \[x\]/i.test(rows[0]) ||
      value.length < 8 ||
      /^<|^(todo|tbd|none)\b/i.test(value) ||
      (/^n\/?a\b/i.test(value) && !/^N\/A — .{8,}/i.test(value))
    ) {
      errors.push(
        label +
          ": check exactly one row and supply evidence or N/A — specific reason.",
      );
      continue;
    }
    evidence.set(label, value);
  }

  const files = changes.map((c) => c.file);
  const touched = (pattern) => files.some((f) => pattern.test(f));
  const updated = (pattern) =>
    changes.some(
      (c) =>
        ["A", "M"].includes(c.status) &&
        c.nonempty !== false &&
        pattern.test(c.file),
    );
  const skipped = (key) => /^N\/A — /i.test(evidence.get(key) || "");
  const required = new Set();
  const functional = files.filter(
    (f) =>
      !testFile.test(f) &&
      !/\.md$/i.test(f) &&
      /^(src\/|public\/|supabase\/|scripts\/|\.github\/workflows\/|\.env|[^/]+\.(?:[cm]?[jt]sx?|html|json|toml|css|sh)$)/.test(
        f,
      ),
  );
  const ui = functional.some((f) =>
    /^(src\/(pages|components)\/|src\/App\.jsx|public\/|index\.html)/.test(f),
  );
  const routing = functional.some((f) =>
    /^src\/(App\.jsx|config\/navConfig\.js)$/.test(f),
  );
  const integration = functional.some((f) =>
    /^(\.env|src\/(?:lib\/clientIntegrations|components\/integrations\/)|supabase\/functions\/_shared\/ai\/adapters\/)/.test(
      f,
    ),
  );
  const access = functional.some((f) =>
    /auth|permission|access|entitlement|tenant|rls/i.test(f),
  );
  // User-facing behaviour can also be delivered by backend or configuration changes.
  const userFacing = ui || routing || (functional.length && updated(docs["User guide"]));
  if (userFacing || touched(knowledgeFile)) required.add("Pip knowledge");
  if (functional.length) {
    required.add("Deployment");
    required.add("Tests");
  }
  for (const change of changes) {
    if (
      change.status !== "A" ||
      !change.file.startsWith(migrations) ||
      !change.file.endsWith(".sql")
    )
      continue;
    const name = change.file.slice(migrations.length);
    if (/^_\d{14}_.+\.rollback\.sql$/.test(name)) {
      if (change.nonempty === false)
        errors.push("Rollback must contain SQL, not just comments.");
      continue;
    }
    if (
      !/^\d{14}_[a-z0-9_]+\.sql$/.test(name) ||
      name.endsWith(".rollback.sql")
    ) {
      errors.push(
        "Use a timestamped migration and an underscore-prefixed rollback file.",
      );
      continue;
    }
    const rollback = migrations + "_" + name.replace(/\.sql$/, ".rollback.sql");
    if (
      !changes.some(
        (c) => c.status === "A" && c.file === rollback && c.nonempty !== false,
      )
    ) {
      errors.push("Missing new rollback: " + rollback);
    }
  }
  if (touched(/^supabase\/migrations\/.*\.sql$/)) {
    required.add("Database");
    required.add("Security");
  }
  if (access) required.add("Security");
  for (const key of required) {
    if (skipped(key))
      errors.push(key + ": evidence is mandatory for these changes.");
  }
  for (const [key, pattern] of Object.entries(docs)) {
    if (evidence.has(key) && !skipped(key) && !updated(pattern)) {
      errors.push(
        key +
          ": update the corresponding documentation or explain why it does not apply.",
      );
    }
  }
  if (
    functional.length &&
    !updated(testFile) &&
    !/^Verified .{12,}/i.test(evidence.get("Tests") || "")
  ) {
    errors.push(
      "Tests: add or update a test, or write Verified followed by the checks run and observed results.",
    );
  }
  if (
    evidence.has("Events") &&
    !skipped("Events") &&
    !updated(/^(src\/|supabase\/|AGENTS\.md$|docs\/MAP_ENGAGEMENT\.md$)/)
  ) {
    errors.push(
      "Events: identify the instrumentation change or explain why it does not apply.",
    );
  }
  const flags = [];
  function review(key, condition) {
    if (condition && skipped(key))
      flags.push(
        key + ": check the N/A justification against the changed files.",
      );
  }
  review("Features", ui || routing || touched(/^src\/lib\/featureFlags/));
  review("User guide", ui);
  review(
    "Architecture",
    routing ||
      functional.some((f) =>
        /^(middleware|supabase\/|src\/(lib|context)\/|\.github\/workflows\/)/.test(
          f,
        ),
      ),
  );
  review(
    "Privacy",
    integration ||
      functional.some((f) =>
        /^(supabase\/functions\/|src\/lib\/|package\.json)/.test(f),
      ),
  );
  review(
    "Events",
    functional.some((f) =>
      /^(src\/pages\/admin\/|src\/components\/|supabase\/functions\/)/.test(f),
    ),
  );
  review(
    "Security",
    functional.some((f) => /^(supabase\/|src\/lib\/)/.test(f)),
  );
  return { errors, flags };
}

export function validKnowledge(content) {
  try {
    const topics = JSON.parse(content);
    const nonblank = v => typeof v === "string" && v.trim().length > 0;
    const list = values => Array.isArray(values) && values.length > 0 && values.every(nonblank);
    return Array.isArray(topics) && topics.length > 0 &&
      topics.every(t => [t?.id, t?.text, t?.reply].every(nonblank) && list(t.terms) && list(t.links)) &&
      new Set(topics.map(t => t.id)).size === topics.length;
  } catch {
    return false;
  }
}

export function diff(base, head = "HEAD") {
  const git = (...args) =>
    execFileSync("git", args, {
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
  const resolve = (ref) =>
    git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").trim();
  const commit = resolve(head);
  const parts = git(
    "diff",
    "--name-status",
    "-z",
    "--no-renames",
    resolve(base) + "..." + commit,
    "--",
  ).split("\0");
  const changes = [];
  for (let i = 0; i < parts.length - 1; i += 2) {
    const status = parts[i],
      file = parts[i + 1];
    const change = { status, file };
    if (
      ["A", "M"].includes(status) &&
      (testFile.test(file) ||
        Object.values(docs).some((pattern) => pattern.test(file)))
    ) {
      change.nonempty = Number(git("cat-file", "-s", commit + ":" + file)) > 0;
    }
    if (
      status === "A" &&
      file.startsWith(migrations) &&
      file.endsWith(".rollback.sql")
    ) {
      const sql = git("show", commit + ":" + file);
      change.nonempty = Boolean(
        sql.replace(/\/\*[\s\S]*?\*\/|--[^\n]*/g, "").trim(),
      );
    }
    if (change.nonempty && knowledgeFile.test(file)) {
      change.nonempty = validKnowledge(git("show", commit + ":" + file));
    }
    changes.push(change);
  }
  return changes;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [base, head, bodyFile] = process.argv.slice(2);
  if (!base)
    throw new Error(
      "Usage: node scripts/pr-compliance.mjs BASE HEAD BODY_FILE",
    );
  const body = bodyFile
    ? readFileSync(bodyFile, "utf8")
    : JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"))
        .pull_request.body || "";
  const changes = diff(base, head);
  const { errors, flags } = check(body, changes);
  console.log("Checked %d changed paths.", changes.length);
  for (const flag of flags) console.log("::warning::" + flag);
  for (const error of errors) console.error("::error::" + error);
  if (errors.length) process.exitCode = 1;
}
