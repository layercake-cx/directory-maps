import React from "react";
import { Link } from "react-router-dom";
import { Button, PageLayout } from "../../components/ui/index.js";
import AdminLayout from "./AdminLayout.jsx";
import EntitlementsPanel from "../../components/admin/EntitlementsPanel.jsx";

export default function AdminPlans() {
  return (
    <AdminLayout>
      <PageLayout head={{ title: "Plans & Entitlements", actions: <Button as={Link} to="/admin/clients">Customers</Button> }}>
        <EntitlementsPanel />
      </PageLayout>
    </AdminLayout>
  );
}
