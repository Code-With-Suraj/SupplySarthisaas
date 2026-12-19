import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import { EmailButton } from '@/components/public/ContactButtons';
import {
  GRIEVANCE_SECTIONS,
  OWNER_REVIEW_NOTICE,
  POLICY_LAST_UPDATED,
} from '@/content/legal/legalContent';

export function GrievancePage() {
  return (
    <LegalPageLayout
      title="Grievance Redressal"
      description="How to submit an account, subscription, payment, technical, privacy, or data-related grievance to Suraj Automation."
      path="/grievance"
      lastUpdated={POLICY_LAST_UPDATED}
      reviewNotice={OWNER_REVIEW_NOTICE}
      sections={GRIEVANCE_SECTIONS}
      emailSubjectKey="grievance"
      extraContent={
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#0F172A]">Submit a Grievance via Email</p>
            <p className="text-xs text-[#475569] mt-0.5">
              Include your registered email, business name, and relevant reference without sharing passwords or OTPs.
            </p>
          </div>
          <EmailButton
            subjectKey="grievance"
            body={
              'Registered Email:\nBusiness Name:\nGrievance Category:\nRelevant Reference (Invoice/Txn ID):\nDescription of Concern:\n'
            }
            label="Email Grievance Desk"
            variant="primary"
          />
        </div>
      }
    />
  );
}

