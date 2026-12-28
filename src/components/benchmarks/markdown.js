export const resourceKinds = {
  methodology: "Methodology",
  research: "Research skill",
  individual: "Individual report skill",
  segment: "Segment report skill",
  global: "Global report skill",
};
export async function readMarkdown(file, kind) {
  if (
    !file ||
    !/^[^/\\\x00-\x1f]+\.md$/i.test(file.name) ||
    file.name.length > 255
  )
    throw Error("Choose a single .md file.");
  if (file.size > 262144)
    throw Error("Choose a Markdown file no larger than 256 KiB.");
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      await file.arrayBuffer(),
    );
  } catch {
    throw Error("Save the file as UTF-8 text and try again.");
  }
  if (!text.trim() || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(text))
    throw Error("Choose a readable, non-empty Markdown file.");
  if (
    kind === "research" &&
    !/^#{1,6}[ \t]+(expected |structured )?outputs?:?[ \t]*\r?\n\s*[^#\s]/im.test(
      text.trimStart(),
    )
  )
    throw Error(
      "Add a ## Expected output heading with the fields to return on the lines below.",
    );
  return text;
}
