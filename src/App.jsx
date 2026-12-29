import React from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import AdminGate from "./components/AdminGate.jsx";
import ClientGate from "./components/ClientGate.jsx";
import FeatureGate from "./components/FeatureGate.jsx";
import { DIRECTORIES_FLAG, CUSTOM_DOMAIN_FLAG, INTEGRATIONS_FLAG } from "./lib/featureFlags.js";

import PublicMap from "./pages/PublicMap.jsx";
import SlugMap from "./pages/SlugMap.jsx";
import Login from "./pages/Login.jsx";
import SignUp from "./pages/SignUp.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Pricing from "./pages/Pricing.jsx";
import Terms from "./pages/Terms.jsx";
import Privacy from "./pages/Privacy.jsx";
import EmbedMap from "./pages/EmbedMap.jsx";
import CustomDomainMap from "./pages/CustomDomainMap.jsx";
import MemcomMapsDemo from "./pages/MemcomMapsDemo.jsx";
import ClaimLogin from "./pages/claim/ClaimLogin.jsx";
import ClaimManager from "./pages/claim/ClaimManager.jsx";
import ClaimFocusedEditor from "./pages/claim/ClaimFocusedEditor.jsx";
import DirectorySiteFrame from "./components/claim/DirectorySiteFrame.jsx";

import AdminPlans from "./pages/admin/AdminPlans.jsx";
import AdminClients from "./pages/admin/AdminClients.jsx";
import AdminUiKit from "./pages/admin/AdminUiKit.jsx";
import AdminListings from "./pages/admin/AdminListings.jsx";
import AdminEditListing from "./pages/admin/AdminEditListing.jsx";
import AdminClientDetail from "./pages/admin/AdminClientDetail.jsx";
import AdminClientNew from "./pages/admin/AdminClientNew.jsx";
import AdminContactDetail from "./pages/admin/AdminContactDetail.jsx";
import AdminMapNew from "./pages/admin/AdminMapNew.jsx";
import AdminMapDashboard from "./pages/admin/AdminMapDashboard.jsx";
import AdminMapData from "./pages/admin/AdminMapData.jsx";
import AdminMapListings from "./pages/admin/AdminMapListings.jsx";
import AdminMapStats from "./pages/admin/AdminMapStats.jsx";
import AdminListingStats from "./pages/admin/AdminListingStats.jsx";
import AdminMaps from "./pages/admin/AdminMaps.jsx";
import AdminUsers from "./pages/admin/AdminUsers.jsx";
import AdminUserDetail from "./pages/admin/AdminUserDetail.jsx";
import AdminDeployments from "./pages/admin/AdminDeployments.jsx";
import AdminErrorLogs from "./pages/admin/AdminErrorLogs.jsx";
import AdminUserActivity from "./pages/admin/AdminUserActivity.jsx";
import AdminSyncLog from "./pages/admin/AdminSyncLog.jsx";
import AdminLeads from "./pages/admin/AdminLeads.jsx";
import AdminDirectories from "./pages/admin/AdminDirectories.jsx";
import AdminDirectoryNew from "./pages/admin/AdminDirectoryNew.jsx";
import AdminDirectoryPanelLayout from "./pages/admin/AdminDirectoryPanelLayout.jsx";
import AdminDirectoryEntryEdit from "./pages/admin/AdminDirectoryEntryEdit.jsx";

import ClientLayout from "./pages/client/ClientLayout.jsx";
import ClientDashboard from "./pages/client/ClientDashboard.jsx";
import ClientHome from "./pages/client/ClientHome.jsx";
import ClientTeam from "./pages/client/ClientTeam.jsx";
import ClientEmail from "./pages/client/ClientEmail.jsx";
import ClientDomains from "./pages/client/ClientDomains.jsx";
import ClientIntegrations from "./pages/client/ClientIntegrations.jsx";
import ClientMapNew from "./pages/client/ClientMapNew.jsx";
import ClientMapDashboard from "./pages/client/ClientMapDashboard.jsx";
import ClientMapData from "./pages/client/ClientMapData.jsx";
import ClientMapListings from "./pages/client/ClientMapListings.jsx";
import MapStats from "./pages/client/MapStats.jsx";
import ListingStats from "./pages/client/ListingStats.jsx";
import { ParticipantReports } from "./components/benchmarks/Delivery.jsx";
import { ClientBenchmarks } from "./components/benchmarks/Benchmarks.jsx";
import { BENCHMARKS_FLAG } from "./lib/featureFlags.js";
import ClientDirectories from "./pages/client/ClientDirectories.jsx";
import ClientDirectoryNew from "./pages/client/ClientDirectoryNew.jsx";
import ClientDirectoryEntryEdit from "./pages/client/ClientDirectoryEntryEdit.jsx";
import ClientCategorisations from "./pages/client/ClientCategorisations.jsx";

import DirectoryOverviewRoute from "./components/directoryPanel/DirectoryOverviewRoute.jsx";
import DirectoryEntriesRoute from "./components/directoryPanel/DirectoryEntriesRoute.jsx";
import DirectoryAiEnrichmentRoute from "./components/directoryPanel/DirectoryAiEnrichmentRoute.jsx";
import DirectoryPagesRoute from "./components/directoryPanel/DirectoryPagesRoute.jsx";
import DirectoryCategoriesRoute from "./components/directoryPanel/DirectoryCategoriesRoute.jsx";
import DirectoryAccreditationsRoute from "./components/directoryPanel/DirectoryAccreditationsRoute.jsx";
import DirectoryLookAndFeelRoute from "./components/directoryPanel/DirectoryLookAndFeelRoute.jsx";
import DirectoryEntryPagesRoute from "./components/directoryPanel/DirectoryEntryPagesRoute.jsx";
import DirectoryBlockLibraryRoute from "./components/directoryPanel/DirectoryBlockLibraryRoute.jsx";
import DirectoryFocusedEditorRoute from "./components/directoryPanel/DirectoryFocusedEditorRoute.jsx";
import DirectorySearchRoute from "./components/directoryPanel/DirectorySearchRoute.jsx";
import DirectoryClaimsRoute from "./components/directoryPanel/DirectoryClaimsRoute.jsx";
import DirectoryEnquiriesRoute from "./components/directoryPanel/DirectoryEnquiriesRoute.jsx";
import DirectoryAnalyticsRoute from "./components/directoryPanel/DirectoryAnalyticsRoute.jsx";
import DirectorySettingsGeneralRoute from "./components/directoryPanel/DirectorySettingsGeneralRoute.jsx";
import DirectorySettingsSeoRoute from "./components/directoryPanel/DirectorySettingsSeoRoute.jsx";
import DirectoryPublishingRoute from "./components/directoryPanel/DirectoryPublishingRoute.jsx";
import DirectoryDomainRoute from "./components/directoryPanel/DirectoryDomainRoute.jsx";
import DirectoryIntegrationsRoute from "./components/directoryPanel/DirectoryIntegrationsRoute.jsx";
import DirectoryAccessGuard from "./components/shell/DirectoryAccessGuard.jsx";

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<PublicMap />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/benchmark-reports" element={<ParticipantReports />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/embed" element={<EmbedMap />} />
      <Route path="/map" element={<CustomDomainMap />} />
      <Route path="/memcom-maps-demo" element={<MemcomMapsDemo />} />
      <Route path="/claim/login" element={<DirectorySiteFrame><ClaimLogin /></DirectorySiteFrame>} />
      <Route path="/claim/manage/:claimId" element={<DirectorySiteFrame><ClaimManager /></DirectorySiteFrame>} />
      <Route path="/claim/edit/:claimId" element={<ClaimFocusedEditor />} />

      {/* Client portal */}
      <Route
        path="/client"
        element={
          <ClientGate>
            <ClientLayout />
          </ClientGate>
        }
      >
        <Route index element={<ClientHome />} />
        <Route path="maps" element={<ClientDashboard />} />
        <Route path="team" element={<ClientTeam />} />
        <Route path="email" element={<ClientEmail />} />
        <Route path="domains" element={<FeatureGate flag={CUSTOM_DOMAIN_FLAG}><ClientDomains /></FeatureGate>} />
        <Route path="integrations" element={<FeatureGate flag={INTEGRATIONS_FLAG}><ClientIntegrations /></FeatureGate>} />
        <Route path="maps/new" element={<ClientMapNew />} />
        <Route path="maps/:mapId" element={<ClientMapDashboard />} />
        <Route path="maps/:mapId/data" element={<ClientMapData />} />
        <Route path="maps/:mapId/listings" element={<ClientMapListings />} />
        <Route path="maps/:mapId/stats" element={<MapStats />} />
        <Route path="maps/:mapId/stats/listings/:listingId" element={<ListingStats />} />
        <Route path="benchmarks" element={<FeatureGate flag={BENCHMARKS_FLAG}><ClientBenchmarks /></FeatureGate>} />
        <Route path="directories" element={<FeatureGate flag={DIRECTORIES_FLAG}><ClientDirectories /></FeatureGate>} />
        <Route path="directories/new" element={<FeatureGate flag={DIRECTORIES_FLAG}><ClientDirectoryNew /></FeatureGate>} />
        <Route
          path="directories/:directoryId"
          element={<FeatureGate flag={DIRECTORIES_FLAG}><DirectoryAccessGuard><Outlet /></DirectoryAccessGuard></FeatureGate>}
        >
          <Route index element={<DirectoryOverviewRoute />} />
          <Route path="entries" element={<DirectoryEntriesRoute />} />
          <Route path="pages" element={<DirectoryPagesRoute />} />
          <Route path="categories" element={<DirectoryCategoriesRoute />} />
          <Route path="accreditations" element={<DirectoryAccreditationsRoute />} />
          <Route path="ai-enrichment" element={<DirectoryAiEnrichmentRoute />} />
          <Route path="look-and-feel" element={<DirectoryLookAndFeelRoute />} />
          <Route path="entry-pages" element={<DirectoryEntryPagesRoute />} />
          <Route path="page-blocks" element={<DirectoryBlockLibraryRoute />} />
          <Route path="edit/:kind/:id" element={<DirectoryFocusedEditorRoute />} />
          {/* Old URL, before Design split into Look & feel and Entry pages */}
          <Route path="design" element={<Navigate to="../look-and-feel" replace />} />
          <Route path="search" element={<DirectorySearchRoute />} />
          <Route path="claims" element={<DirectoryClaimsRoute />} />
          <Route path="email-settings" element={<DirectoryEnquiriesRoute section="settings" />} />
          <Route path="email-log" element={<DirectoryEnquiriesRoute section="log" />} />
          {/* Old URLs, before Emails became its own nav category */}
          <Route path="email-sending" element={<Navigate to="../email-settings" replace />} />
          <Route path="enquiries" element={<Navigate to="../email-settings" replace />} />
          <Route path="insights" element={<DirectoryAnalyticsRoute />} />
          <Route path="analytics" element={<Navigate to="../insights" replace />} />
          <Route path="settings" element={<DirectorySettingsGeneralRoute />} />
          <Route path="seo" element={<DirectorySettingsSeoRoute />} />
          <Route path="publishing" element={<DirectoryPublishingRoute />} />
          <Route path="domain" element={<DirectoryDomainRoute />} />
          <Route path="integrations" element={<DirectoryIntegrationsRoute />} />
          <Route path="entries/:entryId" element={<ClientDirectoryEntryEdit tab="basic" />} />
          <Route path="entries/:entryId/categories" element={<ClientDirectoryEntryEdit tab="categories" />} />
          <Route path="entries/:entryId/content" element={<ClientDirectoryEntryEdit tab="content" />} />
          <Route path="entries/:entryId/seo" element={<ClientDirectoryEntryEdit tab="seo" />} />
          <Route path="entries/:entryId/panel" element={<ClientDirectoryEntryEdit tab="panel" />} />
          <Route path="entries/:entryId/preview" element={<ClientDirectoryEntryEdit tab="preview" />} />
        </Route>
        <Route path="categorisations" element={<FeatureGate flag={DIRECTORIES_FLAG}><ClientCategorisations /></FeatureGate>} />
      </Route>

      {/* Admin root -> clients */}
      <Route path="/admin" element={<Navigate to="/admin/clients" replace />} />

      {/* Admin · UI kit review page (Discover UI; staff only, not linked from the nav) */}
      <Route
        path="/admin/ui-kit"
        element={
          <AdminGate>
            <AdminUiKit />
          </AdminGate>
        }
      />

      <Route path="/admin/plans" element={<AdminGate><AdminPlans /></AdminGate>} />

      {/* Admin · Clients */}
      <Route
        path="/admin/clients"
        element={
          <AdminGate>
            <AdminClients />
          </AdminGate>
        }
      />

      {/* Admin · Maps (searchable list) */}
      <Route
        path="/admin/maps"
        element={
          <AdminGate>
            <AdminMaps />
          </AdminGate>
        }
      />

      {/* Admin · Directories (searchable list) */}
      <Route
        path="/admin/directories"
        element={
          <AdminGate>
            <AdminDirectories />
          </AdminGate>
        }
      />

      {/* Admin · Legacy listings */}
      <Route
        path="/admin/listings"
        element={
          <AdminGate>
            <AdminListings />
          </AdminGate>
        }
      />

      <Route
        path="/admin/listings/:id"
        element={
          <AdminGate>
            <AdminEditListing />
          </AdminGate>
        }
      />

      <Route
        path="/admin/clients/:clientId"
        element={
          <AdminGate>
            <AdminClientDetail />
          </AdminGate>
        }
      />
      <Route
        path="/admin/clients/:clientId/:tab"
        element={
          <AdminGate>
            <AdminClientDetail />
          </AdminGate>
        }
      />
      <Route
        path="/admin/clients/:clientId/contacts/:contactId"
        element={
          <AdminGate>
            <AdminContactDetail />
          </AdminGate>
        }
      />
      <Route
        path="/admin/clients/new"
        element={
          <AdminGate>
            <AdminClientNew />
          </AdminGate>
        }
      />
      <Route
        path="/admin/clients/:clientId/maps/new"
        element={
          <AdminGate>
            <AdminMapNew />
          </AdminGate>
        }
      />

      <Route
        path="/admin/clients/:clientId/maps/:mapId"
        element={
          <AdminGate>
            <AdminMapDashboard />
          </AdminGate>
        }
      />

      <Route
        path="/admin/clients/:clientId/maps/:mapId/data"
        element={
          <AdminGate>
            <AdminMapData />
          </AdminGate>
        }
      />

      <Route
        path="/admin/clients/:clientId/maps/:mapId/listings"
        element={
          <AdminGate>
            <AdminMapListings />
          </AdminGate>
        }
      />

      <Route
        path="/admin/clients/:clientId/maps/:mapId/stats"
        element={
          <AdminGate>
            <AdminMapStats />
          </AdminGate>
        }
      />

      <Route
        path="/admin/clients/:clientId/maps/:mapId/stats/listings/:listingId"
        element={
          <AdminGate>
            <AdminListingStats />
          </AdminGate>
        }
      />

      <Route
        path="/admin/clients/:clientId/directories/new"
        element={
          <AdminGate>
            <AdminDirectoryNew />
          </AdminGate>
        }
      />

      <Route
        path="/admin/clients/:clientId/directories/:directoryId"
        element={
          <AdminGate>
            <AdminDirectoryPanelLayout />
          </AdminGate>
        }
      >
        <Route index element={<DirectoryOverviewRoute />} />
        <Route path="entries" element={<DirectoryEntriesRoute />} />
        <Route path="pages" element={<DirectoryPagesRoute />} />
        <Route path="categories" element={<DirectoryCategoriesRoute />} />
        <Route path="accreditations" element={<DirectoryAccreditationsRoute />} />
        <Route path="ai-enrichment" element={<DirectoryAiEnrichmentRoute />} />
        <Route path="look-and-feel" element={<DirectoryLookAndFeelRoute />} />
        <Route path="entry-pages" element={<DirectoryEntryPagesRoute />} />
        <Route path="page-blocks" element={<DirectoryBlockLibraryRoute />} />
        <Route path="edit/:kind/:id" element={<DirectoryFocusedEditorRoute />} />
        {/* Old URL, before Design split into Look & feel and Entry pages */}
        <Route path="design" element={<Navigate to="../look-and-feel" replace />} />
        <Route path="search" element={<DirectorySearchRoute />} />
        <Route path="claims" element={<DirectoryClaimsRoute />} />
        <Route path="email-settings" element={<DirectoryEnquiriesRoute section="settings" />} />
        <Route path="email-log" element={<DirectoryEnquiriesRoute section="log" />} />
        {/* Old URLs, before Emails became its own nav category */}
        <Route path="email-sending" element={<Navigate to="../email-settings" replace />} />
        <Route path="enquiries" element={<Navigate to="../email-settings" replace />} />
        <Route path="insights" element={<DirectoryAnalyticsRoute />} />
        <Route path="analytics" element={<Navigate to="../insights" replace />} />
        <Route path="settings" element={<DirectorySettingsGeneralRoute />} />
        <Route path="seo" element={<DirectorySettingsSeoRoute />} />
        <Route path="publishing" element={<DirectoryPublishingRoute />} />
        <Route path="domain" element={<DirectoryDomainRoute />} />
        <Route path="integrations" element={<DirectoryIntegrationsRoute />} />
        <Route path="entries/:entryId" element={<AdminDirectoryEntryEdit tab="basic" />} />
        <Route path="entries/:entryId/categories" element={<AdminDirectoryEntryEdit tab="categories" />} />
        <Route path="entries/:entryId/content" element={<AdminDirectoryEntryEdit tab="content" />} />
        <Route path="entries/:entryId/seo" element={<AdminDirectoryEntryEdit tab="seo" />} />
        <Route path="entries/:entryId/panel" element={<AdminDirectoryEntryEdit tab="panel" />} />
        <Route path="entries/:entryId/preview" element={<AdminDirectoryEntryEdit tab="preview" />} />
      </Route>

      <Route
        path="/admin/users"
        element={
          <AdminGate>
            <AdminUsers />
          </AdminGate>
        }
      />
      <Route
        path="/admin/users/:userId"
        element={
          <AdminGate>
            <AdminUserDetail />
          </AdminGate>
        }
      />

      <Route
        path="/admin/deployments"
        element={
          <AdminGate>
            <AdminDeployments />
          </AdminGate>
        }
      />

      <Route
        path="/admin/error-log"
        element={
          <AdminGate>
            <AdminErrorLogs />
          </AdminGate>
        }
      />

      <Route
        path="/admin/user-activity"
        element={
          <AdminGate>
            <AdminUserActivity />
          </AdminGate>
        }
      />

      <Route
        path="/admin/sync-log"
        element={
          <AdminGate>
            <AdminSyncLog />
          </AdminGate>
        }
      />

      <Route
        path="/admin/leads"
        element={
          <AdminGate>
            <AdminLeads />
          </AdminGate>
        }
      />

      {/* Human-readable published map URLs: /:clientSlug/:mapSlug */}
      <Route path="/:clientSlug/:mapSlug" element={<SlugMap />} />

      {/* Fallback route to avoid blank screen on unknown hashes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
