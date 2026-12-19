import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import {
  OWNER_REVIEW_NOTICE,
  POLICY_LAST_UPDATED,
  PRIVACY_POLICY_SECTIONS,
} from '@/content/legal/legalContent';

export function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      description="How SupplySarthi (a product of Suraj Automation) collects, uses, stores, and protects business, account, and operational information."
      path="/privacy-policy"
      lastUpdated={POLICY_LAST_UPDATED}
      reviewNotice={OWNER_REVIEW_NOTICE}
      sections={PRIVACY_POLICY_SECTIONS}
      emailSubjectKey="privacy"
    />
  );
}

