import { LegalPageLayout } from '@/components/public/LegalPageLayout';
import { EmailButton } from '@/components/public/ContactButtons';
import {
  POLICY_LAST_UPDATED,
  SECURITY_SECTIONS,
} from '@/content/legal/legalContent';

export function SecurityPage() {
  return (
    <LegalPageLayout
      title="Protecting Your Business Information"
      description="Verified overview of authentication, role-based access, tenant separation, and responsible security reporting for SupplySarthi."
      path="/security"
      lastUpdated={POLICY_LAST_UPDATED}
      sections={SECURITY_SECTIONS}
      emailSubjectKey="security"
      extraContent={
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#0F172A]">Report a Security Concern</p>
            <p className="text-xs text-[#475569] mt-0.5">
              Please report potential security issues responsibly via email with the subject &ldquo;SupplySarthi Security Concern&rdquo;.
            </p>
          </div>
          <EmailButton
            subjectKey="security"
            body={
              'Summary of Concern:\nAffected Page or Feature:\nSteps to Reproduce (optional):\n\n(Do not include passwords, OTPs, or private customer data.)'
            }
            label="Email Security Contact"
            variant="primary"
          />
        </div>
      }
    />
  );
}

