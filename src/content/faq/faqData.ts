import { BRAND } from '@/config/brand';

export interface FAQCategory {
  category: string;
  items: Array<{ question: string; answer: string }>;
}

export const FAQ_CATEGORIES: FAQCategory[] = [
  {
    category: 'General',
    items: [
      {
        question: 'What is SupplySarthi?',
        answer: `${BRAND.productName} is a multi-tenant B2B supply, distribution, customer ordering, procurement, delivery, GST billing, and receivables management SaaS platform for Indian suppliers and distributors.`,
      },
      {
        question: 'Who developed SupplySarthi?',
        answer: `${BRAND.productName} is developed and operated by ${BRAND.companyName} (${BRAND.brandAttribution}).`,
      },
      {
        question: 'Who should use SupplySarthi?',
        answer:
          'Vegetable and fruit suppliers, grocery and FMCG distributors, dairy suppliers, food ingredient suppliers, HORECA (hotel/restaurant) suppliers, corporate caterers, and institutional B2B suppliers in India.',
      },
      {
        question: 'Can I use it on mobile?',
        answer:
          'Yes. SupplySarthi is responsive across mobile, tablet, and desktop browsers and supports Progressive Web App (PWA) installation where supported.',
      },
    ],
  },
  {
    category: 'Product',
    items: [
      {
        question: 'Can customers place orders directly?',
        answer:
          'Yes. Invited buyers can sign in to the Customer Ordering Portal, browse their approved catalogue, add items to cart, place orders, and view order history and documents.',
      },
      {
        question: 'Can I manage different delivery sites?',
        answer:
          'Yes. You can add multiple delivery sites under each customer account to keep orders, challans, invoices, and site-wise reports cleanly separated.',
      },
      {
        question: 'Can I maintain customer-specific rates?',
        answer:
          'Yes. Customer-wise pricing is included on all plans. Site-wise dynamic pricing (Site Rate > Customer Rate > Default Rate) is included on Growth and Business plans.',
      },
      {
        question: 'Can I generate monthly GST invoices?',
        answer:
          'Yes. You can combine eligible unbilled delivery challans into a consolidated monthly GST Tax Invoice (CGST/SGST or IGST) while preserving distinct daily billing rates and preventing duplicate billing.',
      },
      {
        question: 'Can I track pending payments?',
        answer:
          'Yes. SupplySarthi supports payment recording with FIFO allocation, running customer ledgers, debit/credit notes, and receivables ageing buckets.',
      },
      {
        question: 'Can I export data to Tally?',
        answer:
          'Yes. You can download Tally-compatible XML files for Sales, Receipt, Credit Note, and Debit Note vouchers to import into TallyPrime or Tally.ERP 9. It is a file export workflow, not a live two-way sync.',
      },
    ],
  },
  {
    category: 'Pricing',
    items: [
      {
        question: 'What plans are available?',
        answer:
          'Paid plans are Starter (₹499/month or ₹4,999/year), Growth (₹999/month or ₹9,999/year), and Business (₹1,999/month or ₹19,999/year). Check the Pricing page for full limits and feature comparison.',
      },
      {
        question: 'How does the free trial work?',
        answer:
          'New supplier accounts receive a 14-day free trial (up to 25 customers, 300 monthly orders, and 2 staff seats). Site-wise pricing and Inventory & Stock Control unlock on Growth and Business plans.',
      },
      {
        question: 'How can I upgrade?',
        answer:
          'You can review upgrade options inside Administration → Subscription or contact our team via WhatsApp or email for subscription assistance.',
      },
      {
        question: 'What happens when I reach my plan limit?',
        answer:
          'When active customers, monthly orders, or staff seats reach your plan limit, you can upgrade to a higher tier or contact our team for guidance.',
      },
    ],
  },
  {
    category: 'Account',
    items: [
      {
        question: 'How can I access my account?',
        answer:
          'Click Sign In in the top navigation and log in with your registered email and password (or Google Sign-In where configured).',
      },
      {
        question: 'How can I request assistance?',
        answer: `Visit our Support page or reach us directly on WhatsApp/phone (${BRAND.contact.phoneDisplay}) or email (${BRAND.contact.email}).`,
      },
      {
        question: 'How can I request account deletion?',
        answer:
          'Visit our Account Deletion page for the checklist before closure and how to submit a verified email request.',
      },
    ],
  },
  {
    category: 'Privacy and Security',
    items: [
      {
        question: 'How is business information handled?',
        answer:
          'SupplySarthi enforces multi-tenant workspace separation and does not sell tenant, customer, or vendor records. Read our Privacy Policy and Security page for factual details.',
      },
      {
        question: 'How can I submit a privacy request?',
        answer: `Email ${BRAND.contact.email} with the subject "SupplySarthi Privacy Request" or visit our Data Deletion page for specific instructions.`,
      },
      {
        question: 'How can I report a security concern?',
        answer: `Email ${BRAND.contact.email} with the subject "SupplySarthi Security Concern" and avoid posting sensitive details publicly.`,
      },
    ],
  },
];

