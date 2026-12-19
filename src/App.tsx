import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { WifiOff } from 'lucide-react';
import { useAppStore } from '@/services/engine';

// Public & Auth
import { LandingPage } from '@/marketing/LandingPage';
import { LegalPage } from '@/marketing/LegalPage';
import { ResourcesPage } from '@/marketing/ResourcesPage';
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

const queryClient = new QueryClient();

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
  const [offline, setOffline] = useState(!navigator.onLine);
  const hydrateSupabaseSession = useAppStore((s) => s.hydrateSupabaseSession);

  useEffect(() => {
    void hydrateSupabaseSession();
  }, [hydrateSupabaseSession]);

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {offline && (
        <div className="bg-[#D97706] text-white text-xs font-medium py-1.5 px-4 flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5" />
          You are offline. Cart drafts are preserved locally; orders & invoices require reconnection.
        </div>
      )}
      <BrowserRouter>
        <Routes>
          {/* Public Marketing & Auth */}
          <Route path="/" element={<LandingPage />} />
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
            <Route path="tally" element={<TallyExportPage />} />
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

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  );
}

export default App;

