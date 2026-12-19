import { BRAND } from '@/config/brand';
import type { LegalSection } from '@/components/public/LegalPageLayout';

export const POLICY_LAST_UPDATED = '19 December 2026';

export const OWNER_REVIEW_NOTICE =
  'Notice: Certain commercial and legal details — including formal legal entity registration, office address, appointed grievance officer details, specific retention periods, and refund eligibility rules — are pending final confirmation by Suraj Automation prior to formal commercial release.';

export const PRIVACY_POLICY_SECTIONS: LegalSection[] = [
  {
    id: 'introduction',
    heading: '1. Introduction',
    paragraphs: [
      `${BRAND.productName} is a multi-tenant B2B supply, distribution, customer ordering, procurement, delivery, GST billing, and receivables management SaaS platform developed and operated by ${BRAND.companyName} (${BRAND.brandAttribution}).`,
      `This Privacy Policy explains how ${BRAND.productName} collects, uses, stores, protects, and handles information when you visit our public website or use the ${BRAND.productName} web application.`,
    ],
  },
  {
    id: 'scope',
    heading: '2. Scope of This Policy',
    paragraphs: [
      'This policy distinguishes between three categories of information handled within the platform:',
    ],
    bullets: [
      'Subscriber Account Information: Information belonging to businesses (tenants) and their staff who register for and manage a SupplySarthi account.',
      'Tenant-Managed Business Data: Customer, delivery site, vendor, product, pricing, order, delivery challan, invoice, payment, and ledger records entered or managed independently by each supplier tenant.',
      'Platform Administrative Information: Limited operational logs, subscription records, and support enquiry details handled by Suraj Automation to operate and assist with the platform.',
    ],
  },
  {
    id: 'information-collected',
    heading: '3. Information Collected',
    paragraphs: [
      'Depending on how you interact with SupplySarthi, the platform may collect or process the following categories of information:',
    ],
    bullets: [
      'Account Information: Full name, email address, login credentials (managed via authentication provider), assigned portal role, and invitation records.',
      'Business Information: Supplier business name, contact phone number, business email, GSTIN (if provided), state code, address, bank details for invoice display, and financial year prefix settings.',
      'Customer & Vendor Information: Business names, contact details, mobile numbers, GSTINs, delivery site addresses, credit limits, and negotiated rates stored by each tenant.',
      'Orders & Transaction Information: Customer orders, procurement sheets, purchase orders, goods receipt records, delivery quantities, delivery challans, GST/non-GST invoices, payment receipts, credit/debit notes, complaints, and ledger entries.',
      'Billing & Subscription Information: Selected plan code (Trial, Starter, Growth, Business), billing cycle, subscription status, and usage counts (customers, monthly orders, staff seats).',
      'Technical & Device Information: Browser type, viewport/device characteristics, session state, and basic local browser storage needed for authentication and application stability.',
    ],
  },
  {
    id: 'purpose-and-grounds',
    heading: '4. Purpose of Processing & Applicable Grounds',
    paragraphs: [
      'Information is processed solely to provide, maintain, secure, and support the SupplySarthi platform and requested workflows, including:',
    ],
    bullets: [
      'Authenticating authorized supplier, staff, buyer, and platform administrator users.',
      'Providing multi-tenant ordering, pricing, procurement, delivery, billing, ledger, and reporting features.',
      'Isolating each tenant business workspace from other tenants.',
      'Responding to product demonstrations, technical support requests, and privacy enquiries initiated by you.',
      'Preventing unauthorized access, misuse, or duplicate accounting entries.',
      'Complying with applicable Indian laws, including requirements where relevant under the Digital Personal Data Protection Act, 2023 (DPDP Act) once applicable rules take effect.',
    ],
  },
  {
    id: 'cookies-and-auth',
    heading: '5. Cookies, Local Storage & Authentication Data',
    paragraphs: [
      'SupplySarthi uses essential browser storage and authentication session storage required to keep authorized users signed in and preserve application stability. For the detailed inventory of storage keys used in this application, please review our Cookie and Storage Policy.',
      'SupplySarthi does not load third-party advertising trackers by default.',
    ],
  },
  {
    id: 'service-providers',
    heading: '6. Service Providers & Data Sharing',
    paragraphs: [
      `${BRAND.companyName} does not sell tenant, customer, or vendor records to third parties or share customer data across competing suppliers.`,
      'To operate the application, SupplySarthi relies on infrastructure and technology service providers such as:',
    ],
    bullets: [
      'Supabase: Authentication, PostgreSQL database hosting, real-time updates, and row-level security enforcement.',
      'Vercel: Web application hosting and delivery infrastructure.',
      'External Communication Handoffs (User-Initiated): WhatsApp (wa.me links) and email (mailto links) are opened only when you explicitly click a contact or sharing link.',
    ],
    note: 'External payment gateway integrations, if enabled in a production deployment, are governed by the respective gateway provider terms and privacy practices.',
  },
  {
    id: 'storage-and-retention',
    heading: '7. Data Storage, Transfers & Retention',
    paragraphs: [
      'Data is stored in cloud infrastructure provisioned through our configured service providers (including Supabase and Vercel). Specific server hosting region details and contractual retention periods are maintained separately and may be confirmed with the business owner.',
      'Business accounting records entered by tenants remain accessible inside the workspace while the account is active, subject to any lawful retention requirements under Indian tax or accounting regulations applicable to the tenant business.',
    ],
  },
  {
    id: 'security',
    heading: '8. Data Security Practices',
    paragraphs: [
      'SupplySarthi implements role-based access control, authenticated sessions, multi-tenant database separation (tenant_id scoping with Row Level Security policies), and HTTPS transport security.',
      'No online system can guarantee absolute security. Users are responsible for protecting their login credentials and using strong passwords.',
    ],
  },
  {
    id: 'user-rights',
    heading: '9. User Rights, Consent Withdrawal & Account Deletion',
    paragraphs: [
      'You may request access to, correction of, or deletion of your personal account information, or withdraw consent where processing relies on consent, by contacting us at our official email address.',
      'If you are a buyer or staff user belonging to a supplier tenant, certain business transaction records are controlled by that supplier business (the tenant administrator).',
      'See our Data Deletion and Account Deletion pages for instructions on submitting requests.',
    ],
  },
  {
    id: 'children',
    heading: '10. Children’s Data',
    paragraphs: [
      'SupplySarthi is a B2B business software platform intended for authorized business users and is not directed to individuals under 18 years of age.',
    ],
  },
  {
    id: 'updates-and-contact',
    heading: '11. Policy Updates & Contact Information',
    paragraphs: [
      'We may update this Privacy Policy periodically to reflect product updates or legal requirements. The revised date at the top of this page indicates when it was last updated.',
      `Privacy & Data Contact: ${BRAND.companyName} (${BRAND.productName}) — Email: ${BRAND.contact.email} | Phone / WhatsApp: ${BRAND.contact.phoneDisplay}.`,
    ],
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    heading: '1. Introduction & Acceptance of Terms',
    paragraphs: [
      `These Terms and Conditions govern your access to and use of ${BRAND.productName}, a multi-tenant B2B supply chain, ordering, delivery, GST billing, and receivables SaaS platform operated by ${BRAND.companyName}.`,
      'By accessing the website, registering for a trial, or using any SupplySarthi portal, you agree to be bound by these terms on behalf of yourself and the business you represent.',
    ],
  },
  {
    id: 'definitions',
    heading: '2. Definitions',
    bullets: [
      'Platform / Software: The SupplySarthi web application, buyer portal, supplier portal, and related public documentation.',
      'Tenant / Supplier: A business organization subscribing to SupplySarthi to manage its supply operations.',
      'Buyer / Customer: A business or delivery site invited by a Tenant to place orders and view documents via the Buyer Portal.',
      'User: Any authorized individual (owner, staff member, buyer, or administrator) accessing the Platform.',
    ],
  },
  {
    id: 'accounts',
    heading: '3. Eligibility, Account Registration & Responsibilities',
    paragraphs: [
      'SupplySarthi is intended for legitimate B2B businesses and their authorized representatives. Users must provide accurate registration information, keep credentials confidential, and notify us promptly of any suspected unauthorized access.',
      'Account sharing beyond authorized seats is not permitted.',
    ],
  },
  {
    id: 'subscriptions',
    heading: '4. Subscription Plans, Free Trial & Limits',
    paragraphs: [
      'New supplier accounts are eligible for a 14-day free trial with defined limits (up to 25 customers, 300 monthly orders, and 2 staff seats). Paid plans (Starter, Growth, and Business) provide different limits for active customers, monthly orders, staff seats, and access to advanced modules such as site-wise dynamic pricing and Inventory & Stock Control.',
      'Plan pricing displayed on the Pricing page is subject to active subscription configuration. Taxes, renewal terms, and payment instructions should be confirmed at the time of subscription activation.',
    ],
  },
  {
    id: 'acceptable-use',
    heading: '5. Acceptable Use & Prohibited Activities',
    bullets: [
      'Use the Platform strictly for lawful B2B supply, distribution, billing, and accounting operations.',
      'Do not attempt to access another tenant’s data, bypass access controls, or probe platform vulnerabilities.',
      'Do not upload unlawful, misleading, fraudulent, or malicious content.',
      'Do not misuse WhatsApp or email sharing features to send unsolicited spam.',
    ],
  },
  {
    id: 'customer-data',
    heading: '6. Customer Data & Accounting Responsibilities',
    paragraphs: [
      'Each Tenant retains responsibility for the accuracy, completeness, and legality of all business data entered into SupplySarthi, including product prices, HSN codes, GST rates, GSTIN details, delivery challans, invoices, payments, and Tally exports.',
      'SupplySarthi is a software tool designed to assist business operations. It does not constitute tax, legal, audit, or accounting advice, and does not replace review by a qualified Chartered Accountant or legal advisor.',
    ],
  },
  {
    id: 'ip',
    heading: '7. Intellectual Property',
    paragraphs: [
      `All software code, interfaces, design elements, branding, and product documentation associated with ${BRAND.productName} remain the intellectual property of ${BRAND.companyName} and its licensors. Tenants retain ownership of their own business data and transaction records.`,
    ],
  },
  {
    id: 'third-party',
    heading: '8. Third-Party Services & Availability',
    paragraphs: [
      'SupplySarthi depends on third-party infrastructure providers (such as cloud hosting and database services) and interacts with external tools such as Tally XML import files and user-initiated WhatsApp or email links.',
      'While we work to keep the Platform reliable, maintenance windows, updates, or upstream provider outages may temporarily affect availability. Specific uptime guarantees are not published unless agreed separately in writing.',
    ],
  },
  {
    id: 'suspension',
    heading: '9. Suspension, Termination & Data Export',
    paragraphs: [
      'Accounts may be suspended or restricted in cases of misuse, security risk, or unresolved subscription issues. Tenants may request account closure or data export by contacting our support team.',
      'See our Data Deletion and Account Deletion pages for details on how requests are verified and handled.',
    ],
  },
  {
    id: 'liability',
    heading: '10. Disclaimers & Applicable Law',
    paragraphs: [
      'The Platform is provided on an "as is" and "as available" basis to the extent permitted by applicable law. Nothing in these terms attempts to exclude rights that cannot be excluded under applicable Indian law.',
      'Governing law jurisdiction and formal dispute resolution terms are subject to final confirmation by Suraj Automation.',
    ],
  },
  {
    id: 'contact',
    heading: '11. Contact Information',
    paragraphs: [
      `For questions regarding these Terms and Conditions, contact ${BRAND.companyName} at ${BRAND.contact.email} or ${BRAND.contact.phoneDisplay}.`,
    ],
  },
];

export const REFUND_POLICY_SECTIONS: LegalSection[] = [
  {
    id: 'nature',
    heading: '1. Nature of Subscription Service',
    paragraphs: [
      `${BRAND.productName} is a digital cloud-based B2B SaaS platform operated by ${BRAND.companyName}. Subscriptions grant authorized software access according to the selected plan tier (Starter, Growth, or Business) and billing cycle (monthly or annual).`,
    ],
  },
  {
    id: 'trial',
    heading: '2. Free Trial',
    paragraphs: [
      'New supplier accounts can evaluate SupplySarthi during the 14-day free trial before committing to a paid subscription. We encourage businesses to test ordering, pricing, delivery challans, GST billing, and reporting features during the trial period.',
    ],
  },
  {
    id: 'cancellations',
    heading: '3. Subscription Cancellation & Renewals',
    paragraphs: [
      'You may request cancellation of your upcoming subscription renewal or discuss plan changes by contacting our official support email or WhatsApp number before the renewal date.',
      'Formal terms covering prorated adjustments, cancellation notices, or automatic renewal rules are subject to confirmation by Suraj Automation prior to automated recurring billing.',
    ],
  },
  {
    id: 'billing-issues',
    heading: '4. Duplicate Payments, Failed Transactions & Incorrect Charges',
    paragraphs: [
      'If you experience a duplicate payment, failed transaction where an amount was debited, incorrect charge, or subscription activation issue, please contact us with your registered email address, business name, payment date, and transaction reference ID.',
      'Never share passwords, OTPs, CVVs, or card PINs in any refund or payment enquiry.',
    ],
  },
  {
    id: 'process',
    heading: '5. Refund Enquiry & Review Process',
    paragraphs: [
      'Refund requests are reviewed individually based on the nature of the transaction, verification of payment records, and applicable Indian consumer protection requirements. We do not publish an unverified automatic refund window or fixed processing timeline on this page until confirmed by Suraj Automation.',
      `Submit refund enquiries to ${BRAND.contact.email} with the subject "SupplySarthi Refund Enquiry", or call/WhatsApp ${BRAND.contact.phoneDisplay}.`,
    ],
  },
];

export const SERVICE_DELIVERY_SECTIONS: LegalSection[] = [
  {
    id: 'digital-service',
    heading: '1. Digital Software Service',
    paragraphs: [
      `${BRAND.productName} provides cloud-based digital software services accessible via web browsers and supported Progressive Web App (PWA) installations.`,
      'No physical shipment is involved in a SupplySarthi software subscription. Physical goods ordered, dispatched, and delivered by supplier tenants to their buyers are independent transactions managed by those businesses, not shipped by Suraj Automation.',
    ],
  },
  {
    id: 'activation',
    heading: '2. Account Creation, Trial & Paid Activation',
    bullets: [
      'Account Registration: Suppliers register using an email account or Google Sign-In where configured.',
      'Free Trial Access: After completing onboarding, eligible new workspaces are provisioned on the 14-day free trial.',
      'Paid Subscription Upgrades: Plan upgrades and renewals are reflected on your workspace once payment verification and activation are completed.',
    ],
    note: 'Specific activation turnaround times depend on payment verification status and network availability.',
  },
  {
    id: 'assistance',
    heading: '3. Activation Issues & Technical Assistance',
    paragraphs: [
      `If you face any difficulty accessing your workspace or verifying a subscription upgrade, contact us via WhatsApp or phone at ${BRAND.contact.phoneDisplay}, or email ${BRAND.contact.email}.`,
    ],
  },
];

export const COOKIE_POLICY_SECTIONS: LegalSection[] = [
  {
    id: 'overview',
    heading: '1. Overview',
    paragraphs: [
      `This Cookie and Storage Policy explains what browser storage mechanisms ${BRAND.productName} actually uses to operate securely and reliably.`,
    ],
  },
  {
    id: 'inventory',
    heading: '2. Actual Browser Storage Inventory',
    bullets: [
      'Authentication Session Storage (Essential — localStorage / @supabase/supabase-js): Stores the active user authentication session so signed-in users stay logged in across page reloads.',
      'Pending Invitation Token (Essential — localStorage key "ss_pending_invite"): Temporarily preserves a team or buyer invitation token during email sign-up confirmation.',
      'Asset Recovery Guard (Essential — sessionStorage key "ss_asset_reload_once"): Prevents infinite reload loops if a mobile browser encounters a stale cached JS/CSS chunk after a deployment.',
      'Service Worker & Cache API (Essential — vite-plugin-pwa): Configured with self-destroying update behavior to clear outdated cached assets so users receive current application files.',
    ],
  },
  {
    id: 'analytics',
    heading: '3. Analytics & Optional Tracking',
    paragraphs: [
      'SupplySarthi does not load third-party advertising pixels or invasive tracking scripts by default. The internal marketing event helper only pushes non-PII events to window.dataLayer if explicitly configured and permitted.',
      'Personal form values such as names, phone numbers, emails, business names, and GSTINs are strictly stripped from analytics helper payloads.',
    ],
  },
  {
    id: 'controls',
    heading: '4. Managing Browser Storage',
    paragraphs: [
      'You can clear cookies, localStorage, sessionStorage, or site caches anytime through your browser settings. Clearing essential storage will sign you out of active SupplySarthi sessions and require signing in again.',
    ],
  },
];

export const SECURITY_SECTIONS: LegalSection[] = [
  {
    id: 'approach',
    heading: '1. Our Security Approach',
    paragraphs: [
      `${BRAND.productName} is built with multi-tenant SaaS security practices designed to help separate independent supplier businesses and protect day-to-day operational records.`,
    ],
  },
  {
    id: 'controls',
    heading: '2. Verified Platform Security Practices',
    bullets: [
      'Authenticated Access: Workspace access requires authenticated sign-in managed through Supabase Auth.',
      'Multi-Tenant Data Separation: Tenant-owned tables include tenant_id scoping with PostgreSQL Row Level Security (RLS) policies intended to isolate supplier businesses.',
      'Role-Based Permissions: Separate portals and permission checks distinguish Supplier Owners, Staff roles, Invited Buyers, and Platform Administrators.',
      'Authoritative Backend Calculations: Pricing priority resolution, GST calculations, credit checks, and ledger postings execute through server-side PostgreSQL logic where configured.',
      'Secure Transport & Headers: Hosted over HTTPS with security headers including X-Content-Type-Options, X-Frame-Options: DENY, and Referrer-Policy.',
    ],
  },
  {
    id: 'user-hygiene',
    heading: '3. Account Protection Recommendations',
    bullets: [
      'Use a strong, unique password for your SupplySarthi account.',
      'Review staff roles and remove access for team members who leave your organization.',
      'Never share passwords, OTPs, or invitation links in public groups.',
      'Always verify invoice totals, GST rates, and customer details before issuing tax documents.',
    ],
  },
  {
    id: 'reporting',
    heading: '4. Reporting a Security Concern',
    paragraphs: [
      `If you believe you have discovered a security issue or unauthorized access concern affecting ${BRAND.productName}, please email us promptly at ${BRAND.contact.email} with the subject "SupplySarthi Security Concern" and avoid disclosing sensitive data publicly.`,
    ],
    note: 'We do not make unverified claims regarding third-party security certifications (such as ISO 27001 or SOC 2), absolute security, or guaranteed zero data loss.',
  },
];

export const DATA_DELETION_SECTIONS: LegalSection[] = [
  {
    id: 'how-to-request',
    heading: '1. How to Request Data Deletion',
    paragraphs: [
      `Users may request deletion of applicable personal information associated with their ${BRAND.productName} account by sending an email request to ${BRAND.contact.email} with the subject "SupplySarthi Data Deletion Request".`,
    ],
  },
  {
    id: 'include',
    heading: '2. Information to Include in Your Request',
    bullets: [
      'Full Name',
      'Registered Email Address',
      'Business Name (if applicable)',
      'Clear description of the personal information you want deleted',
    ],
    note: 'Never send passwords, OTPs, PINs, private keys, or unnecessary identity documents when submitting a deletion request.',
  },
  {
    id: 'verification',
    heading: '3. Verification & Tenant Responsibilities',
    paragraphs: [
      'To protect business records from unauthorized removal, we verify identity and account ownership before processing any deletion request.',
      'If you are a buyer or staff user connected to a supplier tenant, certain transaction records (such as issued invoices, delivery challans, and ledger entries) may belong to the tenant business and require coordination with the tenant administrator.',
    ],
  },
  {
    id: 'retention',
    heading: '4. Lawful Retention',
    paragraphs: [
      'Certain financial, GST, audit, or legal records may need to be retained where required under applicable Indian laws. Public forms do not execute automatic destructive database deletions.',
    ],
  },
];

export const ACCOUNT_DELETION_SECTIONS: LegalSection[] = [
  {
    id: 'difference',
    heading: '1. Cancellation vs. Account Deletion',
    paragraphs: [
      'Cancelling a subscription stops future plan renewals while keeping historical records accessible per your plan terms. Account deletion is a request to permanently close your user account and remove eligible personal data after verification.',
    ],
  },
  {
    id: 'roles',
    heading: '2. Account Deletion by Role',
    bullets: [
      'Business Owner (Tenant Administrator): Request workspace closure via email after exporting required invoices, reports, ledgers, and Tally XML files.',
      'Staff Accounts: Business owners can manage or disable staff access from Staff Management inside the supplier portal, or contact us for removal assistance.',
      'Buyer Accounts: Buyers may request removal of their login account via email; suppliers retain legitimate historical transaction records.',
    ],
  },
  {
    id: 'before-closing',
    heading: '3. Checklist Before Requesting Closure',
    bullets: [
      'Export any GST invoices, delivery challans, reports, and Tally XML vouchers needed for your accounting records.',
      'Resolve any pending subscription billing queries or active disputes.',
      `Email ${BRAND.contact.email} with the subject "SupplySarthi Account Deletion Request" from your registered email address.`,
    ],
  },
];

export const DISCLAIMER_SECTIONS: LegalSection[] = [
  {
    id: 'general',
    heading: '1. General Software Information',
    paragraphs: [
      `Information on the ${BRAND.productName} website and product documentation is provided for general informational purposes regarding the software built by ${BRAND.companyName}.`,
    ],
  },
  {
    id: 'tax-accounting',
    heading: '2. GST, Taxation & Accounting Responsibility',
    paragraphs: [
      'SupplySarthi assists businesses with preparing GST invoices, delivery challans, ledgers, reports, and Tally-compatible XML exports. However, SupplySarthi is not a Chartered Accountancy firm, tax advisor, or legal compliance service.',
      'Business owners remain responsible for verifying HSN codes, GST rates, tax calculations, customer GSTINs, invoice numbering, and accounting filings before submitting returns or sharing official documents.',
    ],
  },
  {
    id: 'demo-data',
    heading: '3. Illustrative & Demonstration Data',
    paragraphs: [
      'Any sample figures, interactive sandbox examples, product names, customer names, and illustrative metrics shown on the public marketing site are for demonstration purposes only and do not represent actual customer revenue or guaranteed results.',
    ],
  },
  {
    id: 'external',
    heading: '4. Third-Party Services & External Links',
    paragraphs: [
      'Our website contains links to external services (such as WhatsApp) and documentation references. We do not control external platforms or their independent availability and policies.',
    ],
  },
];

export const ACCEPTABLE_USE_SECTIONS: LegalSection[] = [
  {
    id: 'authorized-use',
    heading: '1. Authorized Business Use',
    paragraphs: [
      `${BRAND.productName} must be used solely for lawful B2B supply chain, ordering, procurement, delivery, billing, and accounting purposes by authorized users.`,
    ],
  },
  {
    id: 'prohibited',
    heading: '2. Prohibited Activities',
    bullets: [
      'Attempting to gain unauthorized access to other tenant workspaces, user accounts, or backend infrastructure.',
      'Submitting fraudulent orders, forged invoices, or misleading business records.',
      'Using platform communication or invitation links to distribute spam or harmful content.',
      'Reverse engineering, disrupting, or overloading platform services.',
      'Infringing intellectual property rights belonging to Suraj Automation or third parties.',
    ],
  },
  {
    id: 'enforcement',
    heading: '3. Reporting Misuse & Enforcement',
    paragraphs: [
      `If you observe misuse or unauthorized activity on the platform, please report it to ${BRAND.contact.email}. Accounts found in material violation of these rules may be restricted or suspended in accordance with our Terms and Conditions.`,
    ],
  },
];

export const GRIEVANCE_SECTIONS: LegalSection[] = [
  {
    id: 'overview',
    heading: '1. Submitting a Grievance or Complaint',
    paragraphs: [
      `${BRAND.companyName} values transparent communication with ${BRAND.productName} users. If you have a concern regarding your account, subscription, payment, technical experience, privacy, or data handling, please contact us through the official channels below.`,
    ],
  },
  {
    id: 'categories',
    heading: '2. Grievance Categories',
    bullets: [
      'Account-related grievance',
      'Subscription-related grievance',
      'Payment dispute or billing concern',
      'Technical issue affecting workspace operations',
      'Privacy request or data-related complaint',
      'Other concerns regarding SupplySarthi',
    ],
  },
  {
    id: 'details-to-include',
    heading: '3. Helpful Information to Include',
    bullets: [
      'Registered Email Address',
      'Business Name',
      'Relevant Transaction or Invoice Reference (if applicable)',
      'Clear description of the concern',
      'Supporting screenshots or details (excluding passwords, OTPs, or PINs)',
    ],
  },
  {
    id: 'contact',
    heading: '4. Official Grievance Contact Channels',
    paragraphs: [
      `Brand: ${BRAND.companyName} (${BRAND.productName})`,
      `Email: ${BRAND.contact.email} (Subject: "SupplySarthi Grievance")`,
      `Phone / WhatsApp: ${BRAND.contact.phoneDisplay}`,
    ],
    note: 'Details of a formally designated Grievance Officer, registered office address, and statutory response timelines are pending confirmation by Suraj Automation and will be updated once finalized.',
  },
];

