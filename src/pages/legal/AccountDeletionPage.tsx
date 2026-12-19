import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import { EmailButton } from '@/components/public/ContactButtons';
import {
  ACCOUNT_DELETION_SECTIONS,
  POLICY_LAST_UPDATED,
} from '@/content/legal/legalContent';

export function AccountDeletionPage() {
  return (
    <LegalPageLayout
      title="Account Deletion"
      description="Information on closing a SupplySarthi account, exporting accounting records beforehand, and submitting a verified deletion request."
      path="/account-deletion"
      lastUpdated={POLICY_LAST_UPDATED}
      sections={ACCOUNT_DELETION_SECTIONS}
      emailSubjectKey="account_deletion"
      extraContent={
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#0F172A]">Request Account Deletion</p>
            <p className="text-xs text-[#475569] mt-0.5">
              Opens your email client to send a verified account closure request from your registered email.
            </p>
          </div>
          <EmailButton
            subjectKey="account_deletion"
            body={
              'Full Name:\nRegistered Email:\nBusiness Name:\nRole (Owner / Staff / Buyer):\nHave you exported required records? (Yes/No):\nReason (optional):\n\n(Please do not include passwords, OTPs, or PINs.)'
            }
            label="Open Email Request"
            variant="primary"
          />
        </div>
      }
    />
  );
}

