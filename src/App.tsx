import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Signup from "./pages/Signup";
import AuthCallback from "./pages/AuthCallback";
import AuthConfirm from "./pages/AuthConfirm";
import OAuthConsent from "./pages/OAuthConsent";
import ResetPassword from "./pages/ResetPassword";
import ChangePassword from "./pages/ChangePassword";
import AdminUsers from "./pages/admin/AdminUsers";

import Dashboard from "./pages/Dashboard";
import CardEditor from "./pages/CardEditor";
import DashboardActivity from "./pages/DashboardActivity";
import DashboardPresentations from "./pages/DashboardPresentations";
import DashboardProfile from "./pages/DashboardProfile";
import DashboardSettings from "./pages/DashboardSettings";
import GlobalLayoutTemplates from "./pages/GlobalLayoutTemplates";
import Workspace from "./pages/Workspace";

import PublicCard from "./pages/PublicCard";
import SharedCard from "./pages/SharedCard";
import CarouselSharePage from "./pages/CarouselSharePage";
import AdminCards from "./pages/AdminCards";
import AdminDataTools from "./pages/AdminDataTools";
import AdminReferrals from "./pages/AdminReferrals";
import AdminDesignPatcher from "./pages/AdminDesignPatcher";
import Gallery from "./pages/Gallery";
import Analytics from "./pages/Analytics";
import Billing from "./pages/Billing";
import BillingSuccess from "./pages/BillingSuccess";
import Tools from "./pages/Tools";
import ResourcesHub from "./pages/ResourcesHub";
import FilesPage from "./pages/resources/FilesPage";

import LinksPage from "./pages/resources/LinksPage";
import DirectoryPage from "./pages/resources/DirectoryPage";
import WaysPage from "./pages/resources/WaysPage";
import FavoritesPage from "./pages/resources/FavoritesPage";
import RecentPage from "./pages/resources/RecentPage";
import AdminResources from "./pages/admin/AdminResources";
import AdminAITraining from "./pages/admin/AdminAITraining";
import AdminGcashPayments from "./pages/admin/AdminGcashPayments";
import AdminEmailDelivery from "./pages/admin/AdminEmailDelivery";
import AdminGlobalProducts from "./pages/admin/AdminGlobalProducts";
import AdminGlobalBrochures from "./pages/admin/AdminGlobalBrochures";
import AdminBrochurePreview from "./pages/admin/AdminBrochurePreview";
import AdminBrochureTemplates from "./pages/admin/AdminBrochureTemplates";
import AdminGlobalPackages from "./pages/admin/AdminGlobalPackages";
import AdminGlobalVideos from "./pages/admin/AdminGlobalVideos";
import AdminGlobalCoverPhotos from "./pages/admin/AdminGlobalCoverPhotos";
import AdminLayoutBackgrounds, { LayoutBackgroundSignInPrompt } from "./pages/admin/AdminLayoutBackgrounds";
import AdminGlobalTestimonies from "./pages/admin/AdminGlobalTestimonies";
import AdminOtpAudit from "./pages/admin/AdminOtpAudit";
import AdminDeviceApprovals from "./pages/admin/AdminDeviceApprovals";
import AdminDailyQuotes from "./pages/admin/AdminDailyQuotes";
import AdminBibleWisdom from "./pages/admin/AdminBibleWisdom";
import BibleWisdomPage from "./pages/BibleWisdom";
import SuperAdminConsole from "./pages/superadmin/SuperAdminConsole";
import UserRolesPage from "./pages/superadmin/UserRolesPage";
import VisibilityPoliciesPage from "./pages/superadmin/VisibilityPoliciesPage";
import CompaniesPage from "./pages/superadmin/CompaniesPage";
import RequireAuth from "./components/auth/RequireAuth";
import RequireVaultAccess from "./components/auth/RequireVaultAccess";
import RequireOnboarding from "./components/auth/RequireOnboarding";
import Onboarding from "./pages/Onboarding";
import Appointments from "./pages/Appointments";
import Leads from "./pages/Leads";
import DashboardVideos from "./pages/DashboardVideos";
import ProspectList from "./pages/ProspectList";
import Referrals from "./pages/Referrals";
import Security from "./pages/Security";
import TeamDirectory from "./pages/TeamDirectory";
import DistributorLocator from "./pages/DistributorLocator";
import NotFound from "./pages/NotFound";
import TableOfContents from "./pages/TableOfContents";
import PageTransition from "./components/PageTransition";
import { AuthProvider } from "./contexts/AuthContext";
import { ActiveCompanyProvider } from "./contexts/ActiveCompanyContext";

const queryClient = new QueryClient();

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><Index /></PageTransition>} />
        <Route path="/auth" element={<PageTransition><Auth /></PageTransition>} />
        <Route path="/signup" element={<PageTransition><Signup /></PageTransition>} />
        <Route path="/auth/callback" element={<PageTransition><AuthCallback /></PageTransition>} />
        <Route path="/auth/confirm" element={<PageTransition><AuthConfirm /></PageTransition>} />
        <Route path="/oauth/consent" element={<PageTransition><OAuthConsent /></PageTransition>} />
        <Route path="/.lovable/oauth/consent" element={<PageTransition><OAuthConsent /></PageTransition>} />

        <Route path="/auth/reset-password" element={<PageTransition><ResetPassword /></PageTransition>} />
        <Route path="/reset-password" element={<PageTransition><ResetPassword /></PageTransition>} />
        <Route path="/change-password" element={<PageTransition><ChangePassword /></PageTransition>} />

        <Route
          path="/onboarding"
          element={
            <PageTransition>
              <RequireAuth>
                <Onboarding />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard"
          element={
            <PageTransition>
              <RequireAuth>
                <RequireOnboarding>
                  <Dashboard />
                </RequireOnboarding>
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/presentations"
          element={
            <PageTransition>
              <RequireAuth>
                <DashboardPresentations />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route path="/dashboard/layout-templates" element={<PageTransition><RequireAuth><GlobalLayoutTemplates /></RequireAuth></PageTransition>} />
        <Route path="/admin/global-layout-templates" element={<PageTransition><RequireAuth><GlobalLayoutTemplates /></RequireAuth></PageTransition>} />
        <Route
          path="/dashboard/activity"
          element={
            <PageTransition>
              <RequireAuth>
                <DashboardActivity />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/profile"
          element={
            <PageTransition>
              <RequireAuth>
                <DashboardProfile />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/settings"
          element={
            <PageTransition>
              <RequireAuth>
                <DashboardSettings />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/workspace"
          element={
            <PageTransition>
              <RequireAuth>
                <Workspace />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/bible-wisdom"
          element={
            <PageTransition>
              <RequireAuth>
                <BibleWisdomPage />
              </RequireAuth>
            </PageTransition>
          }
        />

        <Route
          path="/cards/:id/edit"
          element={
            <PageTransition>
              <RequireAuth>
                <CardEditor />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/cards/:id/analytics"
          element={
            <PageTransition>
              <RequireAuth>
                <Analytics />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/billing/:cardId"
          element={
            <PageTransition>
              <RequireAuth>
                <Billing />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/billing/:cardId/success"
          element={
            <PageTransition>
              <RequireAuth>
                <BillingSuccess />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/appointments"
          element={
            <PageTransition>
              <RequireAuth>
                <Appointments />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/leads"
          element={
            <PageTransition>
              <RequireAuth>
                <Leads />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/videos"
          element={
            <PageTransition>
              <RequireAuth>
                <DashboardVideos />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route path="/c/:slug" element={<PageTransition><PublicCard /></PageTransition>} />
        <Route path="/c/:slug/share/:carouselKind" element={<PageTransition><CarouselSharePage /></PageTransition>} />
        <Route path="/s/:code" element={<PageTransition><SharedCard /></PageTransition>} />
        <Route path="/locator" element={<PageTransition><RequireVaultAccess><DistributorLocator /></RequireVaultAccess></PageTransition>} />
        <Route path="/team/:orgSlug" element={<PageTransition><TeamDirectory /></PageTransition>} />
        <Route
          path="/admin/users"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminUsers />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route

          path="/admin/cards"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminCards />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/data-tools"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminDataTools />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/referrals"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminReferrals />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/email-delivery"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminEmailDelivery />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/gcash-payments"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminGcashPayments />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/ai-training"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminAITraining />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/global-brochures"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminGlobalBrochures />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/global-brochures/preview"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminBrochurePreview />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/brochure-templates"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminBrochureTemplates />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/global-products"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminGlobalProducts />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/global-videos"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminGlobalVideos />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route path="/admin/layout-backgrounds" element={<PageTransition><RequireAuth signedOutContent={<LayoutBackgroundSignInPrompt />}><AdminLayoutBackgrounds /></RequireAuth></PageTransition>} />
        <Route
          path="/admin/global-cover-photos"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminGlobalCoverPhotos />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/global-packages"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminGlobalPackages />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/global-testimonies"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminGlobalTestimonies />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/daily-quotes"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminDailyQuotes />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/bible-wisdom"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminBibleWisdom />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/otp-audit"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminOtpAudit />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/device-approvals"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminDeviceApprovals />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/admin/design-patcher"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminDesignPatcher />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/gallery"
          element={
            <PageTransition>
              <RequireAuth>
                <Gallery />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/tools"
          element={
            <PageTransition>
              <RequireVaultAccess>
                <Tools />
              </RequireVaultAccess>
            </PageTransition>
          }
        />
        <Route
          path="/resources"
          element={
            <PageTransition>
              <RequireVaultAccess>
                <ResourcesHub />
              </RequireVaultAccess>
            </PageTransition>
          }
        />
        <Route
          path="/resources/files"
          element={
            <PageTransition>
              <RequireVaultAccess>
                <FilesPage />
              </RequireVaultAccess>
            </PageTransition>
          }
        />
        <Route
          path="/resources/links"
          element={
            <PageTransition>
              <RequireVaultAccess>
                <LinksPage />
              </RequireVaultAccess>
            </PageTransition>
          }
        />
        <Route
          path="/resources/directory"
          element={
            <PageTransition>
              <RequireVaultAccess>
                <DirectoryPage />
              </RequireVaultAccess>
            </PageTransition>
          }
        />
        <Route
          path="/resources/13-ways"
          element={
            <PageTransition>
              <RequireVaultAccess>
                <WaysPage />
              </RequireVaultAccess>
            </PageTransition>
          }
        />
        <Route
          path="/resources/favorites"
          element={
            <PageTransition>
              <RequireVaultAccess>
                <FavoritesPage />
              </RequireVaultAccess>
            </PageTransition>
          }
        />
        <Route
          path="/resources/recent"
          element={
            <PageTransition>
              <RequireVaultAccess>
                <RecentPage />
              </RequireVaultAccess>
            </PageTransition>
          }
        />
        <Route
          path="/admin/resources"
          element={
            <PageTransition>
              <RequireAuth>
                <AdminResources />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/superadmin"
          element={
            <PageTransition>
              <RequireAuth>
                <SuperAdminConsole />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/superadmin/users"
          element={
            <PageTransition>
              <RequireAuth>
                <UserRolesPage />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/superadmin/visibility"
          element={
            <PageTransition>
              <RequireAuth>
                <VisibilityPoliciesPage />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/superadmin/companies"
          element={
            <PageTransition>
              <RequireAuth>
                <CompaniesPage />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/prospects"
          element={
            <PageTransition>
              <RequireAuth>
                <ProspectList />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/security"
          element={
            <PageTransition>
              <RequireAuth>
                <Security />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/referrals"
          element={
            <PageTransition>
              <RequireAuth>
                <Referrals />
              </RequireAuth>
            </PageTransition>
          }
        />
        <Route
          path="/toc"
          element={
            <PageTransition>
              <RequireAuth>
                <TableOfContents />
              </RequireAuth>
            </PageTransition>
          }
        />
        {/* Custom slug route - must be after all other routes except catch-all */}
        <Route path="/:customSlug" element={<PageTransition><PublicCard customSlug={true} /></PageTransition>} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <Toaster />
    <Sonner />
    <BrowserRouter>
      <AuthProvider>
        <ActiveCompanyProvider>
          <AnimatedRoutes />
        </ActiveCompanyProvider>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
