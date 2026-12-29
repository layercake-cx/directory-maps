import insightTopics from "../../knowledge/pip/directory-insights.json" with { type: "json" };
import access from "../../knowledge/pip/entitlements.json" with { type: "json" };
import branding from "../../knowledge/pip/directory-branding.json" with { type: "json" };

const [insights] = insightTopics;
const tabs = {
  identity: "Logo & identity", palette: "Colour palette", fonts: "Fonts",
  colours: "Site colours", typography: "Typography", header: "Header",
  hero: "Hero banner", listings: "Listings", askai: "Ask AI", footer: "Footer", theme: "Themes",
};
const pages = { insights: "Insights", publishing: "Publishing", search: "Search & Discovery" };

function source(key) {
  const page = pages[key];
  const path = page ? key : `look-and-feel?tab=${key}`;
  return { label: page || tabs[key], to: `directories/:directoryId/${path}` };
}

const normalise = text => text.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ")
  .replace(/\bcolor(s?)\b/g, "colour$1").trim();

export function brandingSuggestions(tab) {
  const topics = branding.filter(topic => topic.links[0] === tab && topic.id !== "brand-overview" && topic.id !== "brand-preview");
  const defaults = ["brand-overview", "brand-palette", "brand-preview"].map(id => branding.find(t => t.id === id));
  return [...new Set([...topics, ...defaults])].slice(0, 3).map(({ id, text }) => ({ id, text }));
}

// Whole phrases only. Specific tasks precede broad topics such as "colours".
export function productHelp(text, page) {
  const query = normalise(text);
  const has = term => (" " + query + " ").includes(" " + term + " ");
  const platform = page.group.id === "platform";
  const customer = page.base.startsWith("/admin/clients/");
  const answer = (platform || customer) && access.find(t => normalise(t.text) === query || t.terms.some(has));
  if (answer) {
    const sources = [{ label: "Plans & Entitlements", to: answer.links[0] }];
    if (answer.id === "access-customer") sources.unshift(customer
      ? { label: "Plan & entitlements", to: answer.links[2] } : { label: "Customers", to: answer.links[1] });
    return { kind: "reply", topicId: answer.id, paragraphs: [answer.reply], sources, params: page.params, base: page.base };
  }
  const directory = page.params.directoryId;
  const inDirectory = directory && directory !== "new" && page.group.id.startsWith("directory-");
  if (!inDirectory && !["directory", "directories", "look and feel"].some(has)) return null;
  if (["map pin", "map marker", "map theme", "email template", "claim banner", "listing logo", "entry logo"].some(has)) return null;
  if (["import", "csv", "billing", "invitation", "password"].some(has)) return null;
  const exact = [insights, ...branding].find(t => normalise(t.text) === query);
  const match = [insights, ...branding].find(t => t.id !== "brand-overview" && t.terms.some(has) && (!t.requires || t.requires.some(has)));
  const overview = branding.find(t => t.id === "brand-overview");
  const topic = exact || (has("site styles") && has("brand") && has("difference") ? overview : match)
    || (overview.terms.some(has) ? overview : null);
  if (!topic) return null;
  const paragraphs = [topic.reply, topic.detail].filter(Boolean);
  const sources = [];
  if (!inDirectory) paragraphs.unshift("Open the directory you want to manage first.");
  else if (!page.canManage && topic !== insights) paragraphs.unshift("Ask an owner or manager to make this change. Look & feel requires management access.");
  else sources.push(...topic.links.map(source));
  return { kind: "reply", topicId: topic.id, paragraphs, sources, params: page.params, base: page.base };
}

// Recheck stored answers when the active directory, portal or permission changes.
export function visibleHelp(message, page) {
  if (!message.topicId) return message;
  if (message.topicId.startsWith("access-")) {
    return page.base === message.base && (page.group.id === "platform" || page.base.startsWith("/admin/clients/"))
      ? message : { ...message, sources: [] };
  }
  if (page.canManage && page.base === message.base && page.params.directoryId === message.params?.directoryId) return message;
  return { ...message, sources: [] };
}
