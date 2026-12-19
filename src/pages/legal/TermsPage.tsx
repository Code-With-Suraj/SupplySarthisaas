import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import {
  OWNER_REVIEW_NOTICE,
  POLICY_LAST_UPDATED,
  TERMS_SECTIONS,
} from '@/content/legal/legalContent';

export function TermsPage() {
  return (
    <LegalPageLayout
      title="Terms and Conditions"
      description="The terms governing use of SupplySarthi B2B supply, ordering, delivery, GST billing, and receivables software operated by Suraj Automation."
      path="/terms-and-conditions"
      lastUpdated={POLICY_LAST_UPDATED}
      reviewNotice={OWNER_REVIEW_NOTICE}
      sections={TERMS_SECTIONS}
      emailSubjectKey="general"
    />
  );
}

