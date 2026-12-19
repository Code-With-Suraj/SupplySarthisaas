import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import { EmailButton } from '@/components/public/ContactButtons';
import {
  DATA_DELETION_SECTIONS,
  POLICY_LAST_UPDATED,
} from '@/content/legal/legalContent';

export function DataDeletionPage() {
  return (
    <LegalPageLayout
      title="Data Deletion Request"
      description="How users can request deletion of applicable personal information associated with their SupplySarthi account."
      path="/data-deletion"
      lastUpdated={POLICY_LAST_UPDATED}
      sections={DATA_DELETION_SECTIONS}
      emailSubjectKey="data_deletion"
      extraContent={
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#0F172A]">Ready to submit a deletion request?</p>
            <p className="text-xs text-[#475569] mt-0.5">
              Opens your email application with the subject &ldquo;SupplySarthi Data Deletion Request&rdquo;.
            </p>
          </div>
          <EmailButton
            subjectKey="data_deletion"
            body={
              'Full Name:\nRegistered Email:\nBusiness Name:\nRequest Description:\n\n(Please do not include passwords, OTPs, or PINs.)'
            }
            label="Open Email Request"
            variant="primary"
          />
        </div>
      }
    />
  );
}

