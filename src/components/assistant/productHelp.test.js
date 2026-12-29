import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import branding from "../../knowledge/pip/directory-branding.json" with { type: "json" };
import { brandingSuggestions, productHelp, visibleHelp } from "./productHelp.js";

const page = { canManage: true, group: { id: "directory-entries" }, params: { directoryId: "dir" }, base: "/client/" };
const admin = { ...page, base: "/admin/clients/org/" };

test("typed branding questions work beyond the design screen in both portals", () => {
  for (const [question, tab] of [
    ["Where do I change my logo?", "identity"],
    ["How do I change my brand colors?", "palette"],
    ["Why hasn't changing my brand colour changed my header?", "header"],
    ["How can I make my logo bigger?", "header"],
    ["Where are the heading fonts?", "fonts"],
    ["Where do I change the font size?", "typography"],
    ["How can I change the Ask AI button colour?", "askai"],
    ["Match the footer to my header", "footer"],
    ["I want a different hero banner", "hero"],
    ["How do I switch my listings to cards?", "listings"],
    ["Can I copy a theme?", "theme"],
    ["How do I change the button colors?", "colours"],
    ["Is this accessible?", "colours"],
  ]) {
    for (const context of [page, admin]) {
      const answer = productHelp(question, context);
      assert.equal(answer.sources[0].to, "directories/:directoryId/look-and-feel?tab=" + tab, question);
      assert.equal(answer.base, context.base);
      assert.equal(answer.params.directoryId, "dir");
    }
  }
});

test("every authored prompt works, links target real tabs and suggestions are distinct", () => {
  const editor = readFileSync(new URL("../experience/LookAndFeelPage.jsx", import.meta.url), "utf8");
  const routes = readFileSync(new URL("../../App.jsx", import.meta.url), "utf8");
  assert.equal(new Set(branding.map(t => t.id)).size, branding.length);
  for (const topic of branding) {
    const answer = productHelp(topic.text, page);
    assert.equal(answer.topicId, topic.id);
    for (const { label, to } of answer.sources) {
      assert.ok(label);
      const [route, tab] = to.split("?tab=");
      assert.ok(routes.includes('path="' + route.split("/").at(-1) + '"'));
      if (tab) {
        assert.ok(editor.includes('["' + tab + '",'));
        const suggestions = brandingSuggestions(tab);
        assert.equal(new Set(suggestions.map(s => s.id)).size, 3);
        assert.equal(productHelp(suggestions[0].text, page).sources[0].to, to);
      }
    }
  }
  assert.match(productHelp("SVG logo?", page).paragraphs[0], /SVG isn’t accepted/);
});

test("members, missing context and restored conversations never get inappropriate links", () => {
  const member = { ...page, canManage: false };
  const answer = productHelp("Where is branding?", admin);
  assert.equal(visibleHelp(answer, admin), answer);
  for (const other of [member, page, { ...admin, params: { directoryId: "other" } }, { ...admin, canManage: false }]) {
    assert.deepEqual(visibleHelp(answer, other).sources, []);
  }
  const restricted = productHelp("Where is branding?", member);
  assert.deepEqual(restricted.sources, []);
  assert.match(restricted.paragraphs[0], /owner or manager/);
  const home = { ...page, group: { id: "home" }, params: {} };
  assert.deepEqual(productHelp("Change my directory logo", home).sources, []);
  assert.equal(productHelp("Change my logo", home), null);
  for (const q of ["How do I import a CSV?", "Change map pin colours", "Why is my listing not showing?", "Change my listing logo"]) {
    assert.equal(productHelp(q, page), null);
  }
});

test("plan and beta guidance targets admin routes only", () => {
  const platform = { ...page, group: { id: "platform" }, base: "/", params: {} };
  const plan = productHelp("Where do I edit a plan?", platform);
  assert.equal(plan.sources[0].to, "/admin/plans");
  assert.equal(productHelp("How do I configure beta access per plan?", platform).sources[0].label, "Plans & Entitlements");
  assert.equal(productHelp("How do I configure beta access per plan?", page), null);
  const beta = productHelp("How do I enable Benchmarks?", admin);
  assert.match(beta.paragraphs[0], /bottom of the customer panel/);
  assert.equal(beta.sources[0].label, "Plan & entitlements");
  assert.equal(beta.base + beta.sources[0].to, "/admin/clients/org/entitlements");
  assert.equal(productHelp("How do I change beta access?", page), null);
  assert.deepEqual(visibleHelp(beta, page).sources, []);
  assert.deepEqual(visibleHelp(plan, platform).sources, plan.sources);
});

test("missing usage guidance points staff to refresh without treating missing values as zero", () => {
  const reply = productHelp("What does pending unavailable mean?", admin);
  assert.match(reply.paragraphs[0], /Refresh/);
  assert.equal(reply.sources[0].to, "entitlements");
  assert.equal(productHelp("What does pending unavailable mean?", page), null);
});

test("recent views lead to directory Insights in both portals", () => {
  for (const portal of [page, admin]) {
    const result = productHelp("Where can I see recent directory views?", portal);
    assert.match(result.paragraphs[0], /including today|includes today/);
    assert.equal(result.base, portal.base);
    assert.equal(result.sources[0].to, "directories/:directoryId/insights");
    const annual = productHelp("Can I see directory views for the last year?", portal);
    assert.match(annual.paragraphs[0], /rolling 12 months/);
    assert.deepEqual(annual.sources, result.sources);
  }
});
