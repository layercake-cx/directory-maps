import test from "node:test";
import assert from "node:assert/strict";
import { readMarkdown, resourceKinds } from "./markdown.js";
const file = (text, name = "sample.md") => ({
  name,
  size: Buffer.byteLength(text),
  arrayBuffer: async () => Buffer.from(text),
});
test("Markdown source stays intact, including literal HTML and line breaks", async () => {
  const text =
    "# Research\r\n<script>example()</script>\r\n## Expected output\r\n- name";
  for (const kind of Object.keys(resourceKinds))
    assert.equal(await readMarkdown(file(text, "file.MD"), kind), text);
});
test("only research skills require structured output instructions", async () => {
  for (const text of ["# Profile", "## Output\n", "## Outputs\n## Notes"])
    await assert.rejects(
      readMarkdown(file(text), "research"),
      /Expected output/,
    );
  assert.equal(await readMarkdown(file("Report"), "segment"), "Report");
});
test("reject empty, binary, invalid UTF-8, oversized and packaged files", async () => {
  for (const f of [
    file(" "),
    file("a\0b"),
    file(Buffer.from([255])),
    file("é".repeat(131073)),
    file("a", "skills.zip"),
  ])
    await assert.rejects(readMarkdown(f, "methodology"));
});
