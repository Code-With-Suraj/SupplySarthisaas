import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import {
  DISCLAIMER_SECTIONS,
  POLICY_LAST_UPDATED,
} from '@/content/legal/legalContent';

export function DisclaimerPage() {
  return (
    <LegalPageLayout
      title="Disclaimer"
      description="Important disclaimers regarding software information, GST and accounting responsibility, illustrative demo data, and third-party services."
      path="/disclaimer"
      lastUpdated={POLICY_LAST_UPDATED}
      sections={DISCLAIMER_SECTIONS}
      emailSubjectKey="general"
    />
  );
}

