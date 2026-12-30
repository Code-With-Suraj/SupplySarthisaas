/**
 * Centralized Official Brand & Platform Contact Configuration.
 *
 * IMPORTANT:
 * - This configuration represents the SupplySarthi SaaS platform operated by Suraj Automation.
 * - Never use these values as replacements for individual tenant, customer, buyer, or vendor
 *   contact information in business workflows or accounting documents.
 */

export const BRAND = {
  companyName: 'Suraj Automation',
  productName: 'SupplySarthi',
  productVersion: '2.0',
  brandAttribution: 'A Product of Suraj Automation',
  founderName: 'Suraj Singh',
  founderRole: 'Founder, Suraj Automation',
  officialDefinition:
    'SupplySarthi is a cloud-based B2B order management, delivery challan, consolidated monthly billing, and customer receivables management software for Indian suppliers and distributors, developed by Suraj Automation.',
  siteUrl: 'https://supplysarthi.in',
  logoPath: '/supplysarthi-logo.png',
  contact: {
    phoneDisplay: '+91 93553 37839',
    phoneE164: '+919355337839',
    whatsappNumber: '919355337839',
    email: 'notifications@supplysarthi.in',
  },
  links: {
    phone: 'tel:+919355337839',
    email: 'mailto:notifications@supplysarthi.in',
    whatsapp: 'https://wa.me/919355337839',
    instagram: 'https://www.instagram.com/supplysarthi',
  },
  social: {
    instagramHandle: '@supplysarthi',
  },
  market: 'India',
  currency: 'INR',
  locale: 'en-IN',
  timezone: 'Asia/Kolkata',
  financialYear: 'April–March',
} as const;

export type BrandConfig = typeof BRAND;

