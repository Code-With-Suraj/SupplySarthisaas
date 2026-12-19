import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import {
  POLICY_LAST_UPDATED,
  SERVICE_DELIVERY_SECTIONS,
} from '@/content/legal/legalContent';

export function ServiceDeliveryPage() {
  return (
    <LegalPageLayout
      title="Digital Service Delivery Policy"
      description="How SupplySarthi delivers digital software access, free trial provisioning, subscription activations, and onboarding assistance."
      path="/service-delivery"
      lastUpdated={POLICY_LAST_UPDATED}
      sections={SERVICE_DELIVERY_SECTIONS}
      emailSubjectKey="subscription"
    />
  );
}

