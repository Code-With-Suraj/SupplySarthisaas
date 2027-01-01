import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { MobileOfflineBanner, MobileUpdatePrompt } from '@/components/mobile';
import { PageSEO } from '@/components/public/PageSEO';
import { useAppStore } from '@/services/engine';
import { supabase } from '@/lib/supabase';

// Public & Marketing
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
import { FeatureLandingPage } from '@/pages/seo/FeatureLandingPage';
import { IndustryLandingPage } from '@/pages/seo/IndustryLandingPage';
import { FEATURE_PAGES } from '@/pages/seo/featurePagesData';
import { INDUSTRY_PAGES } from '@/pages/seo/industryPagesData';

// Code-split Auth & Authenticated Portals (keeps public marketing bundle fast)
const LoginPage = lazy(() => import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const OnboardingPage = lazy(() => import('@/features/onboarding/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));

const SupplierLayout = lazy(() => import('@/components/layouts/SupplierLayout').then((m) => ({ default: m.SupplierLayout })));
const BuyerLayout = lazy(() => import('@/components/layouts/BuyerLayout').then((m) => ({ default: m.BuyerLayout })));
const PlatformLayout = lazy(() => import('@/components/layouts/PlatformLayout').then((m) => ({ default: m.PlatformLayout })));

const SupplierDashboardPage = lazy(() => import('@/features/dashboard/SupplierDashboardPage').then((m) => ({ default: m.SupplierDashboardPage })));
const ProductsPage = lazy(() => import('@/features/products/ProductsPage').then((m) => ({ default: m.ProductsPage })));
const CustomersPage = lazy(() => import('@/features/customers/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const SitesPage = lazy(() => import('@/features/customers/SitesPage').then((m) => ({ default: m.SitesPage })));
const PricingPage = lazy(() => import('@/features/pricing/PricingPage').then((m) => ({ default: m.PricingPage })));
const DeliveredPricingPage = lazy(() => import('@/features/pricing/DeliveredPricingPage').then((m) => ({ default: m.DeliveredPricingPage })));
const PurchasesPage = lazy(() => import('@/features/purchases/PurchasesPage').then((m) => ({ default: m.PurchasesPage })));
const InventoryPage = lazy(() => import('@/features/inventory/InventoryPage').then((m) => ({ default: m.InventoryPage })));
const OrdersPage = lazy(() => import('@/features/orders/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const DemandPage = lazy(() => import('@/features/demand/DemandPage').then((m) => ({ default: m.DemandPage })));
const DeliveriesPage = lazy(() => import('@/features/deliveries/DeliveriesPage').then((m) => ({ default: m.DeliveriesPage })));
const ChallansPage = lazy(() => import('@/features/deliveries/ChallansPage').then((m) => ({ default: m.ChallansPage })));
const InvoicesPage = lazy(() => import('@/features/invoices/InvoicesPage').then((m) => ({ default: m.InvoicesPage })));
const PaymentsPage = lazy(() => import('@/features/payments/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const ChequeTrackingPage = lazy(() => import('@/features/payments/ChequeTrackingPage').then((m) => ({ default: m.ChequeTrackingPage })));
const LedgerPage = lazy(() => import('@/features/ledger/LedgerPage').then((m) => ({ default: m.LedgerPage })));
const OutstandingPage = lazy(() => import('@/features/outstanding/OutstandingPage').then((m) => ({ default: m.OutstandingPage })));
const SmartRecoveryPage = lazy(() => import('@/features/recovery/pages/SmartRecoveryPage').then((m) => ({ default: m.SmartRecoveryPage })));
const NotesPage = lazy(() => import('@/features/notes/NotesPage').then((m) => ({ default: m.NotesPage })));
const ComplaintsPage = lazy(() => import('@/features/complaints/ComplaintsPage').then((m) => ({ default: m.ComplaintsPage })));
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const AdvancedAnalyticsPage = lazy(() => import('@/features/analytics/AdvancedAnalyticsPage').then((m) => ({ default: m.AdvancedAnalyticsPage })));
const TenantAuditLogsPage = lazy(() => import('@/features/audit/TenantAuditLogsPage').then((m) => ({ default: m.TenantAuditLogsPage })));
const TallyExportPage = lazy(() => import('@/features/tally/TallyExportPage').then((m) => ({ default: m.TallyExportPage })));
const StaffPage = lazy(() => import('@/features/settings/StaffPage').then((m) => ({ default: m.StaffPage })));
const SubscriptionPage = lazy(() => import('@/features/settings/SubscriptionPage').then((m) => ({ default: m.SubscriptionPage })));
const BusinessSettingsPage = lazy(() => import('@/features/settings/BusinessSettingsPage').then((m) => ({ default: m.BusinessSettingsPage })));
const BrandingTemplatesPage = lazy(() => import('@/features/settings/BrandingTemplatesPage').then((m) => ({ default: m.BrandingTemplatesPage })));
const SupplierTestimonialsPage = lazy(() => import('@/features/testimonials/SupplierTestimonialsPage').then((m) => ({ default: m.SupplierTestimonialsPage })));

const BuyerHomePage = lazy(() => import('@/buyer/BuyerPortalPages').then((m) => ({ default: m.BuyerHomePage })));
const BuyerCataloguePage = lazy(() => import('@/buyer/BuyerPortalPages').then((m) => ({ default: m.BuyerCataloguePage })));
const BuyerCartPage = lazy(() => import('@/buyer/BuyerPortalPages').then((m) => ({ default: m.BuyerCartPage })));
const BuyerOrdersPage = lazy(() => import('@/buyer/BuyerPortalPages').then((m) => ({ default: m.BuyerOrdersPage })));
const BuyerEditOrderPage = lazy(() => import('@/buyer/BuyerEditOrderPage').then((m) => ({ default: m.BuyerEditOrderPage })));
const BuyerAccountPage = lazy(() => import('@/buyer/BuyerPortalPages').then((m) => ({ default: m.BuyerAccountPage })));

const ToolsHubPage = lazy(() => import('@/pages/tools/ToolsHubPage').then((m) => ({ default: m.ToolsHubPage })));
const DeliveryChallanGeneratorPage = lazy(() => import('@/pages/tools/FreeToolsPages').then((m) => ({ default: m.DeliveryChallanGeneratorPage })));
const MonthlySupplyBillingCalculatorPage = lazy(() => import('@/pages/tools/FreeToolsPages').then((m) => ({ default: m.MonthlySupplyBillingCalculatorPage })));
const CustomerOutstandingCalculatorPage = lazy(() => import('@/pages/tools/FreeToolsPages').then((m) => ({ default: m.CustomerOutstandingCalculatorPage })));
const MissedBillingLossCalculatorPage = lazy(() => import('@/pages/tools/FreeToolsPages').then((m) => ({ default: m.MissedBillingLossCalculatorPage })));
const CompareHubPage = lazy(() => import('@/pages/compare/ComparePages').then((m) => ({ default: m.CompareHubPage })));
const CompareDetailPage = lazy(() => import('@/pages/compare/ComparePages').then((m) => ({ default: m.CompareDetailPage })));
const PlatformSeoPage = lazy(() => import('@/platform/PlatformSeoPage').then((m) => ({ default: m.PlatformSeoPage })));

const PlatformOverviewPage = lazy(() => import('@/platform/PlatformAdminPages').then((m) => ({ default: m.PlatformOverviewPage })));
const PlatformTenantsPage = lazy(() => import('@/platform/PlatformAdminPages').then((m) => ({ default: m.PlatformTenantsPage })));
const PlatformPlansPage = lazy(() => import('@/platform/PlatformAdminPages').then((m) => ({ default: m.PlatformPlansPage })));
const PlatformAuditPage = lazy(() => import('@/platform/PlatformAdminPages').then((m) => ({ default: m.PlatformAuditPage })));

function FeatureDetailRoute() {
  const { slug } = useParams<{ slug?: string }>();
  const data = FEATURE_PAGES.find((f) => f.slug === slug);
  return data ? <FeatureLandingPage data={data} /> : <NotFoundPage />;
}

function IndustryDetailRoute() {
  const { slug } = useParams<{ slug?: string }>();
  const data = INDUSTRY_PAGES.find((i) => i.slug === slug);
  return data ? <IndustryLandingPage data={data} /> : <NotFoundPage />;
}

function PortalLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
      Loading SupplySarthi workspace...
    </div>
  );
}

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
          <Route path="/hi" element={<LandingPage initialLang="hi" />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/tools" element={<Suspense fallback={<PortalLoadingFallback />}><ToolsHubPage /></Suspense>} />
          <Route path="/tools/delivery-challan-generator" element={<Suspense fallback={<PortalLoadingFallback />}><DeliveryChallanGeneratorPage /></Suspense>} />
          <Route path="/tools/monthly-supply-billing-calculator" element={<Suspense fallback={<PortalLoadingFallback />}><MonthlySupplyBillingCalculatorPage /></Suspense>} />
          <Route path="/tools/customer-outstanding-calculator" element={<Suspense fallback={<PortalLoadingFallback />}><CustomerOutstandingCalculatorPage /></Suspense>} />
          <Route path="/tools/missed-billing-loss-calculator" element={<Suspense fallback={<PortalLoadingFallback />}><MissedBillingLossCalculatorPage /></Suspense>} />
          <Route path="/compare" element={<Suspense fallback={<PortalLoadingFallback />}><CompareHubPage /></Suspense>} />
          <Route path="/compare/:slug" element={<Suspense fallback={<PortalLoadingFallback />}><CompareDetailPage /></Suspense>} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/features/:slug" element={<FeatureDetailRoute />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/solutions" element={<SolutionsPage />} />
          <Route path="/solutions/:slug" element={<IndustryDetailRoute />} />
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
          <Route
            path="/login"
            element={
              <Suspense fallback={<PortalLoadingFallback />}>
                <PageSEO
                  title="Sign In | SupplySarthi"
                  description="Sign in to your SupplySarthi supplier or buyer portal."
                  path="/login"
                  noindex
                />
                <LoginPage />
              </Suspense>
            }
          />
          <Route
            path="/auth/callback"
            element={
              <>
                <PageSEO
                  title="Completing Sign In | SupplySarthi"
                  description="Completing SupplySarthi authentication."
                  path="/auth/callback"
                  noindex
                />
                <AuthCallbackPage />
              </>
            }
          />
          <Route
            path="/onboarding"
            element={
              <Suspense fallback={<PortalLoadingFallback />}>
                <PageSEO
                  title="Start 14-Day Free Trial | SupplySarthi"
                  description="Create your SupplySarthi supplier workspace and start a 14-day free trial."
                  path="/onboarding"
                  noindex
                />
                <OnboardingPage />
              </Suspense>
            }
          />

          {/* Supplier Business Portal */}
          <Route
            path="/app"
            element={
              <ProtectedRoute allowedPortal="supplier">
                <Suspense fallback={<PortalLoadingFallback />}>
                  <SupplierLayout />
                </Suspense>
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
            <Route path="cheques" element={<ChequeTrackingPage />} />
            <Route path="ledger" element={<LedgerPage />} />
            <Route path="outstanding" element={<OutstandingPage />} />
          <Route path="recovery" element={<SmartRecoveryPage />} />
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
            <Route path="branding" element={<BrandingTemplatesPage />} />
            <Route path="testimonials" element={<SupplierTestimonialsPage />} />
          </Route>

          {/* Customer Ordering Portal */}
          <Route
            path="/buyer"
            element={
              <ProtectedRoute allowedPortal="buyer">
                <Suspense fallback={<PortalLoadingFallback />}>
                  <BuyerLayout />
                </Suspense>
              </ProtectedRoute>
            }
          >
            <Route index element={<BuyerHomePage />} />
            <Route path="products" element={<BuyerCataloguePage />} />
            <Route path="cart" element={<BuyerCartPage />} />
            <Route path="orders" element={<BuyerOrdersPage />} />
            <Route path="orders/:orderId/edit" element={<BuyerEditOrderPage />} />
            <Route path="account" element={<BuyerAccountPage />} />
          </Route>

          {/* Platform Super Admin */}
          <Route
            path="/platform"
            element={
              <ProtectedRoute allowedPortal="platform">
                <Suspense fallback={<PortalLoadingFallback />}>
                  <PlatformLayout />
                </Suspense>
              </ProtectedRoute>
            }
          >
            <Route index element={<PlatformOverviewPage />} />
            <Route path="tenants" element={<PlatformTenantsPage />} />
            <Route path="plans" element={<PlatformPlansPage />} />
            <Route path="seo" element={<PlatformSeoPage />} />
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

