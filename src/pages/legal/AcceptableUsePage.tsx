import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import {
  ACCEPTABLE_USE_SECTIONS,
  POLICY_LAST_UPDATED,
} from '@/content/legal/legalContent';

export function AcceptableUsePage() {
  return (
    <LegalPageLayout
      title="Acceptable Use Policy"
      description="Rules and expectations for authorized, lawful, and secure use of the SupplySarthi B2B SaaS platform."
      path="/acceptable-use"
      lastUpdated={POLICY_LAST_UPDATED}
      sections={ACCEPTABLE_USE_SECTIONS}
      emailSubjectKey="general"
    />
  );
}

