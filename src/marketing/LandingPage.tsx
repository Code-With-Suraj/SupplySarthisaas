import { lazy, Suspense, useState } from 'react';
import { DemoBookingModal } from './DemoBookingModal';
import { BillingShowcase } from './components/BillingShowcase';
import { ComparisonSection } from './components/ComparisonSection';
import { CredibilityStrip } from './components/CredibilityStrip';
import { FAQSection } from './components/FAQSection';
import { FeatureShowcase } from './components/FeatureShowcase';
import { FinalCTA } from './components/FinalCTA';
import { HeroSection } from './components/HeroSection';
import { IndustrySolutions } from './components/IndustrySolutions';
import { MarketingFooter } from './components/MarketingFooter';
import { MarketingNavbar } from './components/MarketingNavbar';
import { PlanRecommender } from './components/PlanRecommender';
import { PricingSection } from './components/PricingSection';
import { ProblemsSection } from './components/ProblemsSection';
import { WhatsAppButton } from './components/WhatsAppButton';
import { WorkflowSection } from './components/WorkflowSection';

const LazyInteractiveSandbox = lazy(() =>
  import('./InteractiveSandbox').then((mod) => ({ default: mod.InteractiveSandbox }))
);

function SandboxFallback() {
  return (
    <section
      id="sandbox"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-20 text-center text-sm text-[#64748B]"
    >
      Loading interactive product sandbox...
    </section>
  );
}

export function LandingPage() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | undefined>(undefined);

  function openDemo(planName?: string) {
    setSelectedPlan(planName);
    setDemoOpen(true);
  }

  return (
    <div className="min-h-screen bg-white text-[#0F172A] font-sans">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#15803D] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <MarketingNavbar onOpenDemo={openDemo} />

      <main id="main-content">
        <HeroSection onOpenDemo={openDemo} />
        <CredibilityStrip />
        <ProblemsSection />
        <WorkflowSection />
        <FeatureShowcase />
        <BillingShowcase />
        <Suspense fallback={<SandboxFallback />}>
          <LazyInteractiveSandbox onOpenDemo={openDemo} />
        </Suspense>
        <IndustrySolutions onOpenDemo={openDemo} />
        <ComparisonSection />
        <PricingSection onOpenDemo={openDemo} />
        <PlanRecommender onOpenDemo={openDemo} />
        <FAQSection />
        <FinalCTA onOpenDemo={openDemo} />
      </main>

      <MarketingFooter onOpenDemo={openDemo} />
      <WhatsAppButton />

      <DemoBookingModal
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        defaultPlan={selectedPlan}
      />
    </div>
  );
}
