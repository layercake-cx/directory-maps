import test from "node:test";
import assert from "node:assert/strict";
import { analyse } from "./population.js";
const rows = [
  {
    id: 1,
    name: "A",
    city: "York",
    labels: ["Sector: Trade"],
    website: "https://www.example.org",
  },
  { id: 2, name: "B", city: "", labels: [], website: "example.org/branch" },
  { id: 3, name: "C", city: "Bath", labels: ["Sector: Trade"] },
];
const segments = [
  { name: "North", field: "city", value: " york " },
  { name: "Trade", field: "labels", value: "Sector: Trade" },
];
test("counts distinct subjects, overlaps, missing fields and duplicate candidates", () => {
  const result = analyse(rows, { segments, included: [1, 2, 3] });
  assert.deepEqual(result.counts, [1, 2]);
  assert.deepEqual([result.total, result.overlap, result.missing], [3, 1, 1]);
  assert.deepEqual([...result.duplicates], [1, 2]);
});
test("selections affect only this edition", () => {
  const result = analyse(rows, { segments, included: [1, 3] });
  assert.equal(result.total, 2);
  assert.equal(result.duplicates.size, 0);
  assert.equal(result.missing, 0);
  assert.equal(rows.length, 3);
});

test("new editions and later additions require explicit selection", () => {
  assert.equal(analyse(rows, { segments, included: [] }).total, 0);
  assert.deepEqual(
    [...analyse(rows, { segments, included: [1] }).members.keys()],
    [1],
  );
});
