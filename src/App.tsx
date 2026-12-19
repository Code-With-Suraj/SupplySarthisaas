import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { MobileOfflineBanner, MobileUpdatePrompt } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { supabase } from '@/lib/supabase';

// Public & Auth
import { LandingPage } from '@/marketing/LandingPage';
import { LegalPage } from '@/marketing/LegalPage';
import { ResourcesPage } from '@/marketing/ResourcesPage';
import { AboutPage } from '@/pages/company/AboutPage';
import { ContactPage } from '@/pages/company/ContactPage';
import { FeaturesPage } from '@/pages/product/FeaturesPage';
import { HowItWorksPage } from '@/pages/product/HowItWorksPage';
import { SolutionsPage } from '@/pages/product/SolutionsPage';
import { PricingPage as PublicPricingPage } from '@/pages/product/PricingPage';
import { BookDemoPage } from '@/pages/product/BookDemoPage';
import { SupportPage } from '@/pages/support/SupportPage';
import { HelpCenterPage } from '@/pages/support/HelpCenterPage';
import { FAQPage } from '@/pages/support/FAQPage';
import { SecurityPage } from '@/pages/support/SecurityPage';
import { PrivacyPolicyPage } from '@/pages/legal/PrivacyPolicyPage';
import { TermsPage } from '@/pages/legal/TermsPage';
import { RefundPolicyPage } from '@/pages/legal/RefundPolicyPage';
import { ServiceDeliveryPage } from '@/pages/legal/ServiceDeliveryPage';
import { CookiePolicyPage } from '@/pages/legal/CookiePolicyPage';
import { DisclaimerPage } from '@/pages/legal/DisclaimerPage';
import { AcceptableUsePage } from '@/pages/legal/AcceptableUsePage';
import { DataDeletionPage } from '@/pages/legal/DataDeletionPage';
import { AccountDeletionPage } from '@/pages/legal/AccountDeletionPage';
import { GrievancePage } from '@/pages/legal/GrievancePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';

// Layouts
import { SupplierLayout } from '@/components/layouts/SupplierLayout';
import { BuyerLayout } from '@/components/layouts/BuyerLayout';
import { PlatformLayout } from '@/components/layouts/PlatformLayout';

// Supplier Pages
import { SupplierDashboardPage } from '@/features/dashboard/SupplierDashboardPage';
import { ProductsPage } from '@/features/products/ProductsPage';
import { CustomersPage } from '@/features/customers/CustomersPage';
import { SitesPage } from '@/features/customers/SitesPage';
import { PricingPage } from '@/features/pricing/PricingPage';
import { DeliveredPricingPage } from '@/features/pricing/DeliveredPricingPage';
import { PurchasesPage } from '@/features/purchases/PurchasesPage';
import { InventoryPage } from '@/features/inventory/InventoryPage';
import { OrdersPage } from '@/features/orders/OrdersPage';
import { DemandPage } from '@/features/demand/DemandPage';
import { DeliveriesPage } from '@/features/deliveries/DeliveriesPage';
import { ChallansPage } from '@/features/deliveries/ChallansPage';
import { InvoicesPage } from '@/features/invoices/InvoicesPage';
import { PaymentsPage } from '@/features/payments/PaymentsPage';
import { LedgerPage } from '@/features/ledger/LedgerPage';
import { OutstandingPage } from '@/features/outstanding/OutstandingPage';
import { NotesPage } from '@/features/notes/NotesPage';
import { ComplaintsPage } from '@/features/complaints/ComplaintsPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { AdvancedAnalyticsPage } from '@/features/analytics/AdvancedAnalyticsPage';
import { TenantAuditLogsPage } from '@/features/audit/TenantAuditLogsPage';
import { TallyExportPage } from '@/features/tally/TallyExportPage';
import { StaffPage } from '@/features/settings/StaffPage';
import { SubscriptionPage } from '@/features/settings/SubscriptionPage';
import { BusinessSettingsPage } from '@/features/settings/BusinessSettingsPage';

// Buyer Pages
import {
  BuyerAccountPage,
  BuyerCartPage,
  BuyerCataloguePage,
  BuyerHomePage,
  BuyerOrdersPage,
} from '@/buyer/BuyerPortalPages';

// Platform Super Admin Pages
import {
  PlatformAuditPage,
  PlatformOverviewPage,
  PlatformPlansPage,
  PlatformTenantsPage,
} from '@/platform/PlatformAdminPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes default for master/dashboard queries
      gcTime: 30 * 60 * 1000, // 30 minutes garbage collection
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ProtectedRoute({
  allowedPortal,
  children,
}: {
  allowedPortal: 'supplier' | 'buyer' | 'platform';
  children: React.ReactNode;
}) {
  const session = useAppStore((s) => s.session);
  if (!session) return <Navigate to="/login" replace />;
  if (session.activePortal !== allowedPortal) {
    if (session.activePortal === 'platform') return <Navigate to="/platform" replace />;
    if (session.activePortal === 'buyer') return <Navigate to="/buyer" replace />;
    return <Navigate to="/app" replace />;
  }
  return <>{children}</>;
}

function AuthCallbackPage() {
  const navigate = useNavigate();
  const hydrateSupabaseSession = useAppStore((s) => s.hydrateSupabaseSession);

  useEffect(() => {
    let active = true;
    hydrateSupabaseSession().then((res) => {
      if (!active) return;
      if (!res) {
        navigate('/login', { replace: true });
      } else if (res.portal === 'platform') {
        navigate('/platform', { replace: true });
      } else if (res.portal === 'buyer') {
        navigate('/buyer', { replace: true });
      } else if (res.portal === 'onboarding') {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/app', { replace: true });
      }
    });
    return () => {
      active = false;
    };
  }, [hydrateSupabaseSession, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
      Completing sign-in &amp; preparing your workspace...
    </div>
  );
}

export function App() {
  const hydrateSupabaseSession = useAppStore((s) => s.hydrateSupabaseSession);
  const fetchPublicPlans = useAppStore((s) => s.fetchPublicPlans);

  useEffect(() => {
    void fetchPublicPlans();
    void hydrateSupabaseSession();

    const handleFocus = () => {
      void fetchPublicPlans();
    };
    window.addEventListener('focus', handleFocus);

    const client = supabase;
    const channel = client
      ? client
          .channel('ss-rt-public-plans')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'plans' },
            () => {
              void fetchPublicPlans();
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'plan_features' },
            () => {
              void fetchPublicPlans();
            }
          )
          .subscribe()
      : null;

    return () => {
      window.removeEventListener('focus', handleFocus);
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [fetchPublicPlans, hydrateSupabaseSession]);

  return (
    <QueryClientProvider client={queryClient}>
      <MobileOfflineBanner />
      <MobileUpdatePrompt />
      <BrowserRouter>
        <Routes>
          {/* Public Marketing & Auth */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/solutions" element={<SolutionsPage />} />
          <Route path="/pricing" element={<PublicPricingPage />} />
          <Route path="/book-demo" element={<BookDemoPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/help-center" element={<HelpCenterPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-and-conditions" element={<TermsPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/service-delivery" element={<ServiceDeliveryPage />} />
          <Route path="/cookie-policy" element={<CookiePolicyPage />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="/data-deletion" element={<DataDeletionPage />} />
          <Route path="/account-deletion" element={<AccountDeletionPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
          <Route path="/acceptable-use" element={<AcceptableUsePage />} />
          <Route path="/grievance" element={<GrievancePage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/resources/:slug" element={<ResourcesPage />} />
          <Route path="/legal/:doc" element={<LegalPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />

          {/* Supplier Business Portal */}
          <Route
            path="/app"
            element={
              <ProtectedRoute allowedPortal="supplier">
                <SupplierLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<SupplierDashboardPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="demand" element={<DemandPage />} />
            <Route path="deliveries" element={<DeliveriesPage />} />
            <Route path="challans" element={<ChallansPage />} />
            <Route path="delivered-pricing" element={<DeliveredPricingPage />} />
            <Route path="purchases" element={<PurchasesPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="sites" element={<SitesPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="ledger" element={<LedgerPage />} />
            <Route path="outstanding" element={<OutstandingPage />} />
            <Route path="notes" element={<NotesPage />} />
            <Route path="complaints" element={<ComplaintsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="analytics" element={<AdvancedAnalyticsPage />} />
            <Route path="tally" element={<TallyExportPage />} />
            <Route path="audit-logs" element={<TenantAuditLogsPage />} />
            <Route path="staff" element={<StaffPage />} />
            <Route path="subscription" element={<SubscriptionPage />} />
            <Route path="settings" element={<BusinessSettingsPage />} />
          </Route>

          {/* Customer Ordering Portal */}
          <Route
            path="/buyer"
            element={
              <ProtectedRoute allowedPortal="buyer">
                <BuyerLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<BuyerHomePage />} />
            <Route path="products" element={<BuyerCataloguePage />} />
            <Route path="cart" element={<BuyerCartPage />} />
            <Route path="orders" element={<BuyerOrdersPage />} />
            <Route path="account" element={<BuyerAccountPage />} />
          </Route>

          {/* Platform Super Admin */}
          <Route
            path="/platform"
            element={
              <ProtectedRoute allowedPortal="platform">
                <PlatformLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<PlatformOverviewPage />} />
            <Route path="tenants" element={<PlatformTenantsPage />} />
            <Route path="plans" element={<PlatformPlansPage />} />
            <Route path="audit" element={<PlatformAuditPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  );
}

export default App;

