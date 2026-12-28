import { AI_COLOUR_KEYS, isAiHex } from "./askAiTheme.js";
import { FONT_CATALOG } from "./directoryFontCatalog.generated.js";

export const colours = {
  primaryColor: "Links and buttons", primaryDarkColor: "Link hover", accentColor: "Highlights",
  backgroundColor: "Page background", surfaceColor: "Cards and panels", surfaceAltColor: "Logo areas, tags and hover",
  inkColor: "Main text", mutedColor: "Secondary text", lineColor: "Borders and dividers",
  sageColor: "Badges and search band", sageInkColor: "Badge text",
};
export const fonts = { fontHeading: "Heading font", fontBody: "Body font" };
const regionDefaults = {
  headerBackground: "surfaceColor", headerText: "inkColor", footerBackground: "primaryDarkColor",
  footerText: "surfaceColor", footerLink: "accentColor", footerLinkHover: "surfaceColor",
};
const sources = { ...colours, ...fonts, ...regionDefaults, ...Object.fromEntries(AI_COLOUR_KEYS.map(k => [k, k])) };
const names = { primaryColor: "Primary", accentColor: "Accent", inkColor: "Ink", backgroundColor: "Paper", surfaceColor: "Surface" };

export function createBrand(theme, fresh = false) {
  const palette = Object.entries(names).map(([id, name]) => ({ id, name, value: isAiHex(theme[id]) ? theme[id] : "#FFFFFF" }));
  const links = fresh ? Object.fromEntries([...Object.keys(names), ...Object.keys(fonts)].map(k => [k, k])) : {};
  // New themes can follow equal site defaults without changing their initial appearance.
  if (fresh) {
    for (const [key, role] of Object.entries(regionDefaults)) {
      const value = key.endsWith("Background") ? theme[key]?.type === "solid" && theme[key].color : theme[key];
      if (value && value === theme[role]) links[key] = "default";
    }
  }
  return { palette, primaryLogo: theme.logoUrl || "", reversedLogo: "", fonts: { fontHeading: theme.fontHeading, fontBody: theme.fontBody }, links };
}

// Keep resolved values in the public contract. Only the editor needs to interpret links.
export function resolveBrand(theme) {
  const brand = theme.brand;
  if (!brand) return theme;
  const next = { ...theme };
  next.logoUrl = (brand.useReversed && brand.reversedLogo) || brand.primaryLogo || "";
  for (const key of Object.keys(sources)) {
    const id = brand.links[key];
    if (!id) continue;
    if (Object.hasOwn(fonts, key)) {
      if (Object.hasOwn(fonts, id) && Object.hasOwn(FONT_CATALOG, brand.fonts[id])) next[key] = brand.fonts[id];
      continue;
    }
    const value = id === "default" && Object.hasOwn(regionDefaults, key)
      ? next[regionDefaults[key]] : brand.palette.find(c => c.id === id)?.value;
    if (isAiHex(value)) next[key] = key.endsWith("Background") ? { type: "solid", color: value } : value;
  }
  if (next.footerLinkedToHeader) next.footerBackground = next.headerBackground;
  return next;
}

export function loadBrand(theme, stored, fresh) {
  const brand = stored?.brand;
  if (brand && Array.isArray(brand.palette) && brand.palette.every(c => typeof c?.id === "string" &&
    typeof c.name === "string" && isAiHex(c.value)) && brand.links && brand.fonts) {
    return resolveBrand({ ...theme, brand });
  }
  return { ...theme, brand: createBrand(theme, fresh) };
}

export function changeSource(theme, key, id, defaults) {
  const links = { ...theme.brand.links };
  const next = { ...theme, brand: { ...theme.brand, links } };
  if (id === "custom") delete links[key];
  else if (id === "default" && !Object.hasOwn(regionDefaults, key)) {
    delete links[key];
    if (AI_COLOUR_KEYS.includes(key)) delete next[key];
    else if (Object.hasOwn(fonts, key) || theme.brand.palette.some(c => c.id === key)) links[key] = key;
    else next[key] = defaults[key];
  } else links[key] = id;
  return resolveBrand(next);
}

export function brandPreset(theme) {
  const links = { ...theme.brand.links };
  for (const key of AI_COLOUR_KEYS) delete links[key];
  return { ...theme.brand, links };
}
