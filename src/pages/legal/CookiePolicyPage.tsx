import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import {
  COOKIE_POLICY_SECTIONS,
  POLICY_LAST_UPDATED,
} from '@/content/legal/legalContent';

export function CookiePolicyPage() {
  return (
    <LegalPageLayout
      title="Cookie and Storage Policy"
      description="Transparent inventory of browser storage, authentication sessions, and PWA caching actually used by SupplySarthi."
      path="/cookie-policy"
      lastUpdated={POLICY_LAST_UPDATED}
      sections={COOKIE_POLICY_SECTIONS}
      emailSubjectKey="privacy"
    />
  );
}

