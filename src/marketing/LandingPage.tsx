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
import { MarketingLanguageProvider, useMarketingLang } from './context/LanguageContext';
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

function MoreFeatures({ onOpenDemo }: { onOpenDemo: () => void }) {
  const { t } = useMarketingLang();
  return (
    <details className="border-y bg-slate-50">
      <summary className="cursor-pointer px-4 py-6 text-center font-semibold text-emerald-800 hover:underline">
        {t('Explore all features, industries and the customer portal', 'सभी फीचर्स, बिज़नेस और कस्टमर पोर्टल देखें')}
      </summary>
      <FeatureShowcase />
      <IndustrySolutions onOpenDemo={onOpenDemo} />
      <CustomerAdoptionSection />
    </details>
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
      <div className="min-h-screen bg-white text-[#0F172A] font-sans pb-24 lg:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#047857] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        {/* 01. Premium Sticky Navigation */}
        <MarketingNavbar onOpenDemo={openDemo} />

        <main id="main-content" className="[&_section]:scroll-mt-20">
          {/* 02. Hero Section */}
          <HeroSection onOpenDemo={openDemo} />

          <CredibilityStrip />
          <RealProductGallery />
          <TestimonialsSection />
          <PricingSection onOpenDemo={openDemo} />
          <MoreFeatures onOpenDemo={openDemo} />
          <BillingShowcase />
          <Suspense fallback={<SandboxFallback />}>
            <LazyInteractiveSandbox onOpenDemo={openDemo} />
          </Suspense>
          <FounderSection onOpenDemo={openDemo} />
          <FAQSection />
          <FinalCTA onOpenDemo={openDemo} />
        </main>

        {/* 13. Premium Footer */}
        <MarketingFooter onOpenDemo={openDemo} />

        <div className="hidden lg:block">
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
