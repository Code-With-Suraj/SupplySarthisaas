import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import {
  OWNER_REVIEW_NOTICE,
  POLICY_LAST_UPDATED,
  REFUND_POLICY_SECTIONS,
} from '@/content/legal/legalContent';

export function RefundPolicyPage() {
  return (
    <LegalPageLayout
      title="Refund and Cancellation Policy"
      description="Information about SupplySarthi digital subscription cancellations, duplicate or failed payments, and how to submit a refund enquiry."
      path="/refund-policy"
      lastUpdated={POLICY_LAST_UPDATED}
      reviewNotice={OWNER_REVIEW_NOTICE}
      sections={REFUND_POLICY_SECTIONS}
      emailSubjectKey="refund"
    />
  );
}

