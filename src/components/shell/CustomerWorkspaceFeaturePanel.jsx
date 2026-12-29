import React from "react";
import FeaturePanel from "./FeaturePanel.jsx";

export default function CustomerWorkspaceFeaturePanel({ clientId, clientName }) {
  const basePath = `/admin/clients/${encodeURIComponent(clientId)}`;
  return (
    <FeaturePanel
      title={clientName ?? "…"}
      backHref="/admin/clients"
      backLabel="Back to customers"
      groups={[
        {
          items: [
            { id: "maps", label: "Maps", route: basePath },
            { id: "directories", label: "Directories", route: `${basePath}/directories` },
            { id: "benchmarks", label: "Benchmarks", route: `${basePath}/benchmarks` },
          ],
        },
        {
          divider: true,
          items: [
            { id: "categorisations", label: "Categories", route: `${basePath}/categorisations` },
            { id: "users", label: "Users", route: `${basePath}/users` },
          ],
        },
        {
          divider: true,
          items: [
            { id: "messaging", label: "Messaging", route: `${basePath}/messaging` },
            { id: "domains", label: "Domains", route: `${basePath}/domains` },
            { id: "integrations", label: "Integrations", route: `${basePath}/integrations` },
          ],
        },
        {
          divider: true,
          items: [
            { id: "entitlements", label: "Plan & entitlements", route: `${basePath}/entitlements` },
            { id: "details", label: "Customer details", route: `${basePath}/details` },
          ],
        },
      ]}
    />
  );
}
