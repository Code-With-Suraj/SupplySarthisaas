import { BRAND } from '@/config/brand';
import type { Plan } from '@/types/database';
import { getPlanFeatures } from '@/utils/planFeatures';

/**
 * Authoritative Entity Identifiers (consistent across all JSON-LD graphs).
 */
export const ENTITY_IDS = {
  website: `${BRAND.siteUrl}/#website`,
  organization: `${BRAND.siteUrl}/#organization`,
  founder: `${BRAND.siteUrl}/#founder`,
  software: `${BRAND.siteUrl}/#software`,
} as const;

export interface PublicPlanSummary {
  code: string;
  name: string;
  description: string;
  monthlyPriceInr: number;
  yearlyPriceInr: number;
  trialDays: number;
  maxCustomers: number;
  maxMonthlyOrders: number;
  maxStaffSeats: number;
  features: {
    digitalPod: boolean;
    procurementStock: boolean;
    inventoryControl: boolean;
    siteWisePricing: boolean;
    tallyExport: boolean;
    chequeTracking: boolean;
    advancedAnalytics: boolean;
    auditLogs: boolean;
  };
}

/**
 * Explicitly verified product capabilities (must match live platform features).
 */
export const VERIFIED_CAPABILITIES = [
  'Customer Ordering Portal',
  'Customer Document Portal (Invoice, Challan, Note and Ledger PDF Downloads)',
  'Customer-Wise Pricing (All Plans)',
  'Site-Wise Dynamic Pricing (Growth and Business Plans)',
  'Consolidated Item-Wise Procurement Requirements',
  'Purchase Orders, GRN, Vendor Payments and Vendor Ledgers (Growth and Business Plans)',
  'Inventory and Stock Control (Growth and Business Plans)',
  'Delivery Management, Digital Delivery Challans and Digital POD',
  'Delivered Product Rate Adjustment Before Invoicing',
  'Daily and Monthly Consolidated GST Tax Invoices',
  'Payment Recording, FIFO Allocation and Outstanding Ageing',
  'Cheque and PDC Tracking Register (Growth and Business Plans)',
  'Credit Notes and Debit Notes',
  'Tally-Compatible XML Voucher Export (Growth and Business Plans)',
  '25 Built-In Business, Sales, GST and Ageing Reports',
] as const;

/**
 * Explicit product limitations / non-features (kept honest for users & AI engines).
 */
export const VERIFIED_LIMITATIONS = [
  'No automatic real-time two-way Tally synchronization (manual XML file export only).',
  'No automatic WhatsApp order parsing or WhatsApp Business API integration.',
  'No automatic GST return filing (GSTR-1/3B), e-invoicing IRP, or e-way bill generation.',
  'No GPS delivery tracking or native Android/iOS store apps (responsive Web / installable PWA).',
] as const;

/**
 * Whitelisted public projection of subscription plans.
 * Never exposes internal IDs, tenant data, billing secrets, or service-role keys.
 */
export function buildPublicPlanSummaries(plans: Plan[]): PublicPlanSummary[] {
  return plans
    .filter((p) => p.is_active)
    .map((p) => {
      const f = getPlanFeatures(p.code, p);
      return {
        code: p.code,
        name: p.name,
        description: p.description,
        monthlyPriceInr: p.monthly_price,
        yearlyPriceInr: p.yearly_price,
        trialDays: p.trial_days,
        maxCustomers: p.max_customers,
        maxMonthlyOrders: p.max_monthly_orders,
        maxStaffSeats: p.max_staff_seats,
        features: {
          digitalPod: f.digitalPod,
          procurementStock: f.procurementStock,
          inventoryControl: f.inventoryControl,
          siteWisePricing: f.siteWisePricing,
          tallyExport: f.tallyExport,
          chequeTracking: f.chequeTracking,
          advancedAnalytics: f.advancedAnalytics,
          auditLogs: f.auditLogs,
        },
      };
    });
}

function describePlanOffer(plan: PublicPlanSummary, cycle: 'monthly' | 'yearly'): string {
  const included: string[] = [];
  if (plan.features.siteWisePricing) included.push('site-wise dynamic pricing');
  if (plan.features.procurementStock) included.push('Procurement & Stock');
  if (plan.features.inventoryControl) included.push('Inventory & Stock Control');
  if (plan.features.tallyExport) included.push('Tally XML export');
  if (plan.features.chequeTracking) included.push('Cheque & PDC tracking');
  if (plan.features.advancedAnalytics) included.push('Advanced Analytics');
  if (plan.features.auditLogs) included.push('Audit Logs');

  const base = `Up to ${plan.maxCustomers} customers, ${plan.maxMonthlyOrders.toLocaleString('en-IN')} monthly orders, ${plan.maxStaffSeats} staff ${plan.maxStaffSeats === 1 ? 'seat' : 'seats'}.`;
  if (included.length === 0) {
    return `${base} Includes customer-wise pricing, ordering portal, delivery challans, GST billing, customer ledger and outstanding tracking. Site-wise pricing, procurement/inventory and Tally XML export require Growth or Business.`;
  }
  const suffix = cycle === 'yearly' ? ' Billed annually.' : '';
  return `${base} Includes ${included.join(', ')}.${suffix}`;
}

/**
 * Generates live SoftwareApplication offers synchronized from public plan configuration.
 */
export function buildSoftwareOffers(plans: Plan[]): Array<Record<string, unknown>> {
  const summaries = buildPublicPlanSummaries(plans).filter((p) => p.code !== 'trial');
  const offers: Array<Record<string, unknown>> = [];
  for (const p of summaries) {
    offers.push({
      '@type': 'Offer',
      name: `${p.name} Plan (Monthly)`,
      price: String(p.monthlyPriceInr),
      priceCurrency: 'INR',
      billingDuration: 'P1M',
      availability: 'https://schema.org/InStock',
      url: `${BRAND.siteUrl}/pricing`,
      description: describePlanOffer(p, 'monthly'),
    });
    offers.push({
      '@type': 'Offer',
      name: `${p.name} Plan (Yearly)`,
      price: String(p.yearlyPriceInr),
      priceCurrency: 'INR',
      billingDuration: 'P1Y',
      availability: 'https://schema.org/InStock',
      url: `${BRAND.siteUrl}/pricing`,
      description: describePlanOffer(p, 'yearly'),
    });
  }
  return offers;
}

/**
 * Builds the authoritative connected @graph JSON-LD for SupplySarthi, Suraj Automation, and Suraj Singh.
 */
export function buildCoreEntityGraph(options: {
  plans: Plan[];
  sameAs?: string[];
  includeSoftware?: boolean;
}): Array<Record<string, unknown>> {
  const sameAs = (options.sameAs ?? []).filter((u) => /^https?:\/\//i.test(u));

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'WebSite',
      '@id': ENTITY_IDS.website,
      name: BRAND.productName,
      url: BRAND.siteUrl,
      inLanguage: BRAND.locale,
      publisher: { '@id': ENTITY_IDS.organization },
      description: BRAND.officialDefinition,
    },
    {
      '@type': 'Organization',
      '@id': ENTITY_IDS.organization,
      name: BRAND.companyName,
      brand: {
        '@type': 'Brand',
        name: BRAND.productName,
      },
      founder: { '@id': ENTITY_IDS.founder },
      url: BRAND.siteUrl,
      logo: `${BRAND.siteUrl}${BRAND.logoPath}`,
      areaServed: { '@type': 'Country', name: 'India' },
      ...(sameAs.length > 0 ? { sameAs } : {}),
      knowsAbout: [
        'B2B Order Management Software',
        'Customer Ordering Portals',
        'Customer-Wise and Site-Wise Pricing',
        'Order Consolidation and Procurement Planning',
        'Delivery Challan Management',
        'Monthly Consolidated GST Invoicing',
        'Customer Ledger and Receivables Ageing',
        'Tally-Compatible XML Voucher Export',
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: BRAND.contact.phoneE164,
        email: BRAND.contact.email,
        contactType: 'customer service',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
    },
    {
      '@type': 'Person',
      '@id': ENTITY_IDS.founder,
      name: BRAND.founderName,
      jobTitle: 'Founder',
      worksFor: { '@id': ENTITY_IDS.organization },
      description:
        'Founder of Suraj Automation and creator of SupplySarthi, experienced in corporate catering operations and data analytics.',
      url: `${BRAND.siteUrl}/about`,
      image: `${BRAND.siteUrl}/images/landing/founder-suraj-singh.jpg`,
    },
  ];

  if (options.includeSoftware !== false) {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': ENTITY_IDS.software,
      name: BRAND.productName,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: 'B2B Order Management, Distribution & GST Billing Software',
      operatingSystem: 'Web, Progressive Web App',
      url: BRAND.siteUrl,
      publisher: { '@id': ENTITY_IDS.organization },
      author: { '@id': ENTITY_IDS.founder },
      description: BRAND.officialDefinition,
      featureList: [...VERIFIED_CAPABILITIES],
      offers: buildSoftwareOffers(options.plans),
    });
  }

  return graph;
}

/**
 * Generates an up-to-date, UTF-8 safe llms.txt string synchronized directly with public plans.
 */
export function generateLlmsTxt(plans: Plan[]): string {
  const summaries = buildPublicPlanSummaries(plans);
  const pricingLines = summaries.map((p) => {
    const flags: string[] = [];
    if (p.features.siteWisePricing) flags.push('site-wise pricing');
    if (p.features.procurementStock) flags.push('Procurement & Stock');
    if (p.features.inventoryControl) flags.push('Inventory & Stock Control');
    if (p.features.chequeTracking) flags.push('Cheque & PDC tracking');
    if (p.features.tallyExport) flags.push('Tally XML Export');
    if (p.features.advancedAnalytics) flags.push('Advanced Analytics');
    if (p.features.auditLogs) flags.push('Audit Logs');

    const priceStr =
      p.code === 'trial'
        ? '₹0'
        : `₹${p.monthlyPriceInr.toLocaleString('en-IN')}/month or ₹${p.yearlyPriceInr.toLocaleString('en-IN')}/year`;
    const featStr =
      flags.length > 0
        ? `includes ${flags.join(', ')}`
        : 'customer-wise pricing; no Procurement & Stock, Inventory, Site-wise Pricing, Cheque Tracking, or Tally XML Export';
    return `- **${p.name}**: ${priceStr} (up to ${p.maxCustomers} customers, ${p.maxMonthlyOrders.toLocaleString('en-IN')} monthly orders, ${p.maxStaffSeats} staff ${p.maxStaffSeats === 1 ? 'seat' : 'seats'}; ${featStr}).`;
  });

  return `# ${BRAND.productName}

> ${BRAND.officialDefinition}

## Official Entity Information

- **Product**: ${BRAND.productName}
- **Official Website**: ${BRAND.siteUrl}/
- **Publisher**: ${BRAND.companyName} (${BRAND.brandAttribution})
- **Founder**: ${BRAND.founderName}
- **Target Market**: Indian B2B suppliers, wholesalers, and distributors
- **Core Positioning**: Daily Deliveries. One Monthly Invoice.

## Verified Product Capabilities

${VERIFIED_CAPABILITIES.map((c) => `- ${c}`).join('\n')}

## Verified Pricing Plans (INR)

${pricingLines.join('\n')}

## Explicit Non-Features / Limitations

${VERIFIED_LIMITATIONS.map((l) => `- ${l}`).join('\n')}

## Key Public URLs

- [Home](${BRAND.siteUrl}/)
- [Features](${BRAND.siteUrl}/features)
- [Monthly Consolidated Billing](${BRAND.siteUrl}/features/monthly-consolidated-billing)
- [B2B Order Management](${BRAND.siteUrl}/features/b2b-order-management)
- [Delivery Challan Software](${BRAND.siteUrl}/features/delivery-challan-software)
- [Customer Ordering Portal](${BRAND.siteUrl}/features/customer-ordering-portal)
- [Customer-Wise Pricing](${BRAND.siteUrl}/features/customer-wise-pricing)
- [Site-Wise Pricing](${BRAND.siteUrl}/features/site-wise-pricing)
- [Outstanding Payment Tracking](${BRAND.siteUrl}/features/outstanding-payment-tracking)
- [Tally XML Export](${BRAND.siteUrl}/features/tally-xml-export)
- [Industry Solutions](${BRAND.siteUrl}/solutions)
- [Free Tools & Templates](${BRAND.siteUrl}/tools)
- [Competitor Comparisons](${BRAND.siteUrl}/compare)
- [Pricing](${BRAND.siteUrl}/pricing)
- [Resources & Guides](${BRAND.siteUrl}/resources)
- [FAQs](${BRAND.siteUrl}/faq)
- [About Us](${BRAND.siteUrl}/about)
- [Contact Us](${BRAND.siteUrl}/contact)
- [Book a Free Demo](${BRAND.siteUrl}/book-demo)

## Official Support & Contact

- **WhatsApp / Phone**: ${BRAND.contact.phoneDisplay}
- **Email**: ${BRAND.contact.email}
`;
}

/**
 * Generates clean BreadcrumbList JSON-LD for any public route.
 */
export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path === '/' ? `${BRAND.siteUrl}/` : `${BRAND.siteUrl}${item.path}`,
    })),
  };
}
