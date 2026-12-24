import { lazy, Suspense, useEffect, useState } from 'react';
import { DemoBookingModal } from './DemoBookingModal';
import { BillingShowcase } from './components/BillingShowcase';
import { CredibilityStrip } from './components/CredibilityStrip';
import { CustomerAdoptionSection } from './components/CustomerAdoptionSection';
import { FAQSection } from './components/FAQSection';
import { FeatureShowcase } from './components/FeatureShowcase';
import { FinalCTA } from './components/FinalCTA';
import { FounderSection } from './components/FounderSection';
import { HeroSection } from './components/HeroSection';
import { IndustrySolutions } from './components/IndustrySolutions';
import { MarketingFooter } from './components/MarketingFooter';
import { MarketingNavbar } from './components/MarketingNavbar';
import { MobileConversionBar } from './components/MobileConversionBar';
import { PricingSection } from './components/PricingSection';
import { RealProductGallery } from './components/RealProductGallery';
import { TestimonialsSection } from './components/TestimonialsSection';
import { WhatsAppButton } from './components/WhatsAppButton';
import { MarketingLanguageProvider } from './context/LanguageContext';
import { trackMarketingEvent } from './utils/marketingAnalytics';

const LazyInteractiveSandbox = lazy(() =>
  import('./InteractiveSandbox').then((mod) => ({ default: mod.InteractiveSandbox }))
);

function SandboxFallback() {
  return (
    <section
      id="sandbox"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-20 text-center text-sm text-[#64748B]"
    >
      Loading interactive product tour...
    </section>
  );
}

export function LandingPage() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | undefined>(undefined);

  useEffect(() => {
    trackMarketingEvent('landing_page_view', { path: '/' });
  }, []);

  function openDemo(planName?: string) {
    setSelectedPlan(planName);
    setDemoOpen(true);
  }

  return (
    <MarketingLanguageProvider>
      <div className="min-h-screen bg-white text-[#0F172A] font-sans pb-16 md:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#047857] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        {/* 01. Premium Sticky Navigation */}
        <MarketingNavbar onOpenDemo={openDemo} />

        <main id="main-content">
          {/* 02. Hero Section */}
          <HeroSection onOpenDemo={openDemo} />

          {/* 03. Compact Product Trust Strip */}
          <CredibilityStrip />

          {/* 04. Interactive Monthly Billing Demonstration */}
          <BillingShowcase />

          {/* 05. Core Features Bento Grid */}
          <FeatureShowcase />

          {/* 05b. Real Product Screenshots Gallery (12 Screens + Lightbox) */}
          <RealProductGallery />

          {/* 06. Interactive Product Tour */}
          <Suspense fallback={<SandboxFallback />}>
            <LazyInteractiveSandbox onOpenDemo={openDemo} />
          </Suspense>

          {/* 07. Industry Solutions */}
          <IndustrySolutions onOpenDemo={openDemo} />

          {/* 08. Customer Adoption & Mobile Portal Showcase */}
          <CustomerAdoptionSection />

          {/* 09. Product Proof & Founder Section */}
          <FounderSection onOpenDemo={openDemo} />

          {/* 09b. Verified Supplier Testimonials (live from Supabase) */}
          <TestimonialsSection />

          {/* 10. Pricing Section (with Compare Table, Plan Recommender & ROI Calculator) */}
          <PricingSection onOpenDemo={openDemo} />

          {/* 11. FAQ Section */}
          <FAQSection />

          {/* 12. Final Conversion Section */}
          <FinalCTA onOpenDemo={openDemo} />
        </main>

        {/* 13. Premium Footer */}
        <MarketingFooter onOpenDemo={openDemo} />

        <div className="hidden md:block">
          <WhatsAppButton />
        </div>
        <MobileConversionBar onOpenDemo={openDemo} />

        <DemoBookingModal
          open={demoOpen}
          onClose={() => setDemoOpen(false)}
          defaultPlan={selectedPlan}
        />
      </div>
    </MarketingLanguageProvider>
  );
}
