import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { changeSource, resolveBrand, brandPreset } from "../src/lib/directoryBrand.js";

const vite = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, optimizeDeps: { noDiscovery: true } });
const { themeFromDirectory, serializeTheme, applyPresetValues } = await vite.ssrLoadModule("/src/lib/directoryThemeDraft.js");
const { NATURAL } = await vite.ssrLoadModule("/src/lib/directoryThemePresets.js");
await vite.close();
const load = theme_json => themeFromDirectory({ theme_json });
const link = (t, key, id) => changeSource(t, key, id, NATURAL);

test("legacy colours, logo, gradient and font remain independent", () => {
  const original = { primaryColor: "#012345", logoUrl: "logo.png", fontHeading: "Inter", headerBackground: { type: "gradient", gradient: { stops: [] } } };
  const t = load(original);
  t.brand.palette[0].value = "#112233";
  t.brand.fonts.fontHeading = "Spectral";
  const saved = serializeTheme(t);
  for (const key of Object.keys(original)) assert.deepEqual(saved[key], original[key]);
  assert.deepEqual(load(saved).brand.links, {});
});

test("links resolve before publishing, survive reload and detach individually", () => {
  let t = link(load({}), "headerBackground", "primaryColor");
  t = link(t, "footerLink", "primaryColor");
  t = link(t, "aiAccent", "primaryColor");
  t.brand.palette[0].name = "Marine";
  t.brand.palette[0].value = "#001122";
  t.footerLinkedToHeader = true;
  t = load(serializeTheme(t));
  assert.equal(t.headerBackground.color, "#001122");
  assert.deepEqual(t.footerBackground, t.headerBackground);
  assert.equal(t.aiAccent, "#001122");
  t = link(t, "footerLink", "custom");
  t.brand.palette[0].value = "#334455";
  assert.equal(resolveBrand(t).footerLink, "#001122");
  assert.equal(resolveBrand(t).primaryColor, "#334455");
  assert.equal(link(t, "aiAccent", "default").aiAccent, undefined);
  assert.equal(link(t, "footerLink", "default").footerLink, t.accentColor);
});

test("brand fonts, selected logo and presets round-trip without AI links", () => {
  const t = link(load({}), "aiAccent", "accentColor");
  Object.assign(t.brand, { primaryLogo: "light.png", reversedLogo: "dark.png", useReversed: true });
  t.brand.fonts.fontHeading = "Inter";
  const saved = serializeTheme(t);
  assert.equal(saved.logoUrl, "dark.png");
  assert.equal(saved.fontHeading, "Inter");
  assert.equal(brandPreset(saved).links.aiAccent, undefined);
  const applied = applyPresetValues(load(saved), NATURAL);
  assert.equal(applied.logoUrl, "dark.png");
  assert.equal(applied.brand.primaryLogo, "light.png");
  assert.equal(applied.fontHeading, NATURAL.fontHeading);
  assert.equal(applied.aiAccent, saved.aiAccent);
});

test("site defaults follow their role while custom region values stay fixed", () => {
  let t = load({});
  assert.equal(t.brand.links.headerText, "default");
  t.brand.palette.find(c => c.id === "inkColor").value = "#abcdef";
  t = resolveBrand(t);
  assert.equal(t.headerText, "#abcdef");
  t = link(t, "headerText", "custom");
  t.brand.palette.find(c => c.id === "inkColor").value = "#010203";
  assert.equal(serializeTheme(t).headerText, "#abcdef");
  assert.equal(link(t, "headerText", "default").headerText, "#010203");
});

test("saved brand copies preserve custom palette IDs and leave the destination AI colour alone", () => {
  const t = load({});
  t.brand.palette.push({ id: "custom-id", name: "Ocean", value: "#223344" });
  const preset = link(t, "footerLink", "custom-id");
  const applied = applyPresetValues(load({ aiAccent: "#441122" }), { ...preset, brand: brandPreset(preset) });
  assert.equal(applied.aiAccent, "#441122");
  assert.equal(applied.footerLink, "#223344");
  assert.equal(load(serializeTheme(applied)).brand.links.footerLink, "custom-id");
});

test("malformed palette metadata falls back to saved flat values", () => {
  const t = load({ primaryColor: "#101112", logoUrl: "original.png", brand: { palette: [null] } });
  assert.equal(serializeTheme(t).primaryColor, "#101112");
  assert.equal(t.brand.primaryLogo, "original.png");
});
