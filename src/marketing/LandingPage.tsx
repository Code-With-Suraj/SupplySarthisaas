import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { PageSEO } from '@/components/public/PageSEO';
import { BRAND } from '@/config/brand';
import { buildCoreEntityGraph } from '@/config/publicSeoConfig';
import { getVerifiedSameAsList, useSeoStore } from '@/config/seoStore';
import { useAppStore } from '@/services/engine';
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
import { ProblemsSection } from './components/ProblemsSection';
import { RealProductGallery } from './components/RealProductGallery';
import { TestimonialsSection } from './components/TestimonialsSection';
import { WhatsAppButton } from './components/WhatsAppButton';
import { WorkflowSection } from './components/WorkflowSection';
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

export function LandingPage({ initialLang }: { initialLang?: 'en' | 'hi' } = {}) {
  const [demoOpen, setDemoOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | undefined>(undefined);
  const plans = useAppStore((s) => s.plans);
  const socialProfiles = useSeoStore((s) => s.socialProfiles);
  const isHindi = initialLang === 'hi';

  const coreGraph = useMemo(
    () =>
      buildCoreEntityGraph({
        plans,
        sameAs: getVerifiedSameAsList(socialProfiles),
        includeSoftware: true,
      }),
    [plans, socialProfiles]
  );

  useEffect(() => {
    trackMarketingEvent('landing_page_view', { path: isHindi ? '/hi' : '/' });
  }, [isHindi]);

  function openDemo(planName?: string) {
    setSelectedPlan(planName);
    setDemoOpen(true);
  }

  return (
    <MarketingLanguageProvider initialLang={initialLang}>
      <PageSEO
        title={
          isHindi
            ? 'B2B ऑर्डर और मासिक बिलिंग सॉफ्टवेयर | SupplySarthi'
            : 'B2B Order & Monthly Billing Software | SupplySarthi'
        }
        description={
          isHindi
            ? 'रोज़ के ऑर्डर, डिलीवरी चालान, ग्राहक के अलग रेट, महीने की GST बिलिंग और बकाया पेमेंट एक ही जगह संभालें। 14-दिन का फ्री ट्रायल शुरू करें।'
            : 'Manage B2B orders, delivery challans, monthly GST billing, customer rates and outstanding payments. Built for Indian suppliers. Try SupplySarthi free.'
        }
        path={isHindi ? '/hi' : '/'}
        lang={isHindi ? 'hi-IN' : 'en-IN'}
        alternates={[
          { hrefLang: 'en-IN', href: `${BRAND.siteUrl}/` },
          { hrefLang: 'hi-IN', href: `${BRAND.siteUrl}/hi` },
          { hrefLang: 'x-default', href: `${BRAND.siteUrl}/` },
        ]}
        jsonLd={coreGraph}
      />
      <div className="ss-landing-editorial min-h-screen bg-white text-[#0F172A] font-sans pb-16 md:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#047857] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        {/* 01. Sticky Navigation */}
        <MarketingNavbar onOpenDemo={openDemo} />

        <main id="main-content">
          {/* 02. Conversion-Focused Hero with Interactive Monthly Billing Preview */}
          <HeroSection onOpenDemo={openDemo} />

          {/* 03. Compact Product Trust Strip */}
          <CredibilityStrip />

          {/* 04. Business Problem & Solution */}
          <ProblemsSection />

          {/* 05. How SupplySarthi Works */}
          <WorkflowSection />

          {/* 06. Interactive Monthly Billing Demonstration */}
          <BillingShowcase />

          {/* 07. Actual Product Screenshots Gallery */}
          <RealProductGallery />

          {/* 08. Interactive Product Tour */}
          <Suspense fallback={<SandboxFallback />}>
            <LazyInteractiveSandbox onOpenDemo={openDemo} />
          </Suspense>

          {/* 09. Pricing & Plans (dynamic from Supabase) */}
          <PricingSection onOpenDemo={openDemo} />

          {/* 10. Industry-Specific Solutions */}
          <IndustrySolutions onOpenDemo={openDemo} />

          {/* 11. Customer Ordering & Adoption */}
          <CustomerAdoptionSection />

          {/* 12. Additional Product Features */}
          <FeatureShowcase />

          {/* 13. Verified Supplier Testimonials (hidden automatically if none) */}
          <TestimonialsSection />

          {/* 14. Product Proof & Founder Section */}
          <FounderSection onOpenDemo={openDemo} />

          {/* 15. Frequently Asked Questions */}
          <FAQSection />

          {/* 16. Final Conversion Section */}
          <FinalCTA onOpenDemo={openDemo} />
        </main>

        {/* 17. Professional Footer */}
        <MarketingFooter onOpenDemo={openDemo} />

        <div className="hidden md:block">
          <WhatsAppButton />
        </div>
        <MobileConversionBar onOpenDemo={openDemo} hidden={demoOpen} />

        <DemoBookingModal
          open={demoOpen}
          onClose={() => setDemoOpen(false)}
          defaultPlan={selectedPlan}
        />
      </div>
    </MarketingLanguageProvider>
  );
}
