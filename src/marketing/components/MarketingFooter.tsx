import { PublicFooter } from '@/components/public/PublicFooter';

interface MarketingFooterProps {
  onOpenDemo?: (planName?: string) => void;
}

/**
 * Unified footer wrapper used on the landing page so all public pages share
 * a single footer implementation with centralized brand and contact configuration.
 */
export function MarketingFooter(_props: MarketingFooterProps) {
  return <PublicFooter />;
}
