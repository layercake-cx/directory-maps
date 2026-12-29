import { useContext, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { brandingSuggestions } from "./productHelp.js";
import { DirectoryContext } from "../../context/directoryContext.js";
import { resolveRouteGroup, MOCK } from "./mockResponses.js";

/**
 * Derives "what the user is looking at" from the route plus data the layout already loaded (directory name,
 * organisation name). No fetches. Returns { group, params, base, chip, welcome, pageLabel, thing }.
 */
export default function useAssistantContext({ orgName, context }) {
  const { pathname, search } = useLocation();
  const { directory, canManage = false } = useContext(DirectoryContext) || {};
  return useMemo(() => {
    const { group, params, base, pageLabel: resolvedLabel } = resolveRouteGroup(pathname);
    const pageLabel = pathname.endsWith("/entry-pages") ? "Entry pages" : resolvedLabel || group.pageLabel;
    const prompts = group.id === "directory-design"
      ? brandingSuggestions(new URLSearchParams(search).get("tab") || "identity")
      : group.prompts;
    const inDirectory = group.id.startsWith("directory-") && directory?.name;
    const where = context === "platform" && group.id === "platform"
      ? "Platform"
      : inDirectory ? directory.name : orgName || "Your workspace";
    const chip = `${where} › ${pageLabel}`;
    const thing = inDirectory ? directory.name : group.id === "platform" ? "the platform" : orgName || "your workspace";
    const welcome = (group.welcome || "What can I help with?").replace("{directory}", directory?.name || "this directory");
    return { group, params, base, chip, welcome, pageLabel, thing, canManage, prompts };
  }, [pathname, search, directory?.name, canManage, orgName, context]);
}

export { MOCK };
