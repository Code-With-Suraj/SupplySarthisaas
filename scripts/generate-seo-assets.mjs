import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SITE_URL = 'https://supplysarthi.in';
const LAST_MOD = '2026-12-25';

/**
 * Authoritative build-time public plan config (synchronized with src/services/seedData.ts
 * and verified against Supabase plans schema). Zero secrets or tenant data.
 */
const PUBLIC_PLANS = [
  {
    code: 'trial',
    name: '14-Day Free Trial',
    monthlyPriceInr: 0,
    yearlyPriceInr: 0,
    trialDays: 14,
    maxCustomers: 25,
    maxMonthlyOrders: 300,
    maxStaffSeats: 2,
    advancedModules: false,
  },
  {
    code: 'starter',
    name: 'Starter',
    monthlyPriceInr: 499,
    yearlyPriceInr: 4999,
    trialDays: 14,
    maxCustomers: 25,
    maxMonthlyOrders: 300,
    maxStaffSeats: 3,
    advancedModules: false,
  },
  {
    code: 'growth',
    name: 'Growth',
    monthlyPriceInr: 999,
    yearlyPriceInr: 9999,
    trialDays: 14,
    maxCustomers: 100,
    maxMonthlyOrders: 1500,
    maxStaffSeats: 5,
    advancedModules: true,
  },
  {
    code: 'business',
    name: 'Business',
    monthlyPriceInr: 1999,
    yearlyPriceInr: 19999,
    trialDays: 14,
    maxCustomers: 500,
    maxMonthlyOrders: 5000,
    maxStaffSeats: 15,
    advancedModules: true,
  },
];

const OFFICIAL_DEFINITION =
  'SupplySarthi is a cloud-based B2B order management, delivery challan, consolidated monthly billing, and customer receivables management software for Indian suppliers and distributors, developed by Suraj Automation.';

/**
 * Authoritative public indexable route manifest for:
 * 1. dist/sitemap.xml & public/sitemap.xml
 * 2. Route-specific prerendered HTML shells (dist/<route>/index.html)
 * 3. Synchronized public/llms.txt & public/data/public-product-config.json
 */
const ROUTES = [
  {
    path: '/',
    lang: 'en-IN',
    title: 'B2B Order & Monthly Billing Software | SupplySarthi',
    description:
      'Manage B2B orders, delivery challans, monthly GST billing, customer rates and outstanding payments. Built for Indian suppliers. Try SupplySarthi free.',
    h1: 'Daily Deliveries. One Monthly Invoice.',
    intro: OFFICIAL_DEFINITION,
    bullets: [
      'Customer Ordering Portal for self-service repeat B2B orders (no app install required)',
      'Customer-wise pricing on all plans; site-wise dynamic pricing on Growth & Business',
      'Automatic item-wise order consolidation for morning procurement',
      'Digital delivery challans, Digital POD, and monthly consolidated GST invoicing',
      'Customer ledger, FIFO receipt allocation, Cheque/PDC tracking (Growth+), and receivables ageing',
      'Manual Tally-compatible XML voucher export (Growth & Business plans)',
    ],
    sections: [
      {
        heading: 'Subscription Plans (INR)',
        text: '14-Day Free Trial: ₹0 (25 customers, 300 orders/mo, 2 staff). Starter: ₹499/month or ₹4,999/year (25 customers, 300 orders/mo, 3 staff). Growth: ₹999/month or ₹9,999/year (100 customers, 1,500 orders/mo, 5 staff; includes site-wise pricing, Procurement & Stock, Inventory, Cheque & PDC tracking, Tally XML export). Business: ₹1,999/month or ₹19,999/year (500 customers, 5,000 orders/mo, 15 staff).',
      },
      {
        heading: 'What Are SupplySarthi’s Limitations?',
        text: 'No live two-way Tally sync (manual XML export only). No automatic WhatsApp order parsing or WhatsApp Business API. No automatic GSTR-1/3B return filing, e-invoicing IRP, or e-way bill generation. No GPS delivery tracking or native Android/iOS apps (responsive Web/PWA).',
      },
    ],
    priority: '1.0',
    changefreq: 'weekly',
  },
  {
    path: '/hi',
    lang: 'hi-IN',
    title: 'B2B ऑर्डर और मासिक बिलिंग सॉफ्टवेयर | SupplySarthi',
    description:
      'रोज़ के ऑर्डर, डिलीवरी चालान, ग्राहक के अलग रेट, महीने की GST बिलिंग और बकाया पेमेंट एक ही जगह संभालें। 14-दिन का फ्री ट्रायल शुरू करें।',
    h1: 'रोज़ की सप्लाई। महीने का एक बिल।',
    intro:
      'SupplySarthi भारतीय B2B सप्लायर, थोक व्यापारियों और डिस्ट्रीब्यूटर के लिए बनाया गया क्लाउड-आधारित ऑर्डर मैनेजमेंट, डिलीवरी चालान, मासिक GST बिलिंग और बकाया पेमेंट सॉफ्टवेयर है।',
    bullets: [
      'ग्राहकों के लिए सेल्फ-सर्विस ऑर्डरिंग पोर्टल (कोई ऐप इंस्टॉल करने की ज़रूरत नहीं)',
      'ग्राहक के अलग रेट (सभी प्लान) और साइट-वाइज प्राइसिंग (Growth और Business)',
      'सुबह की खरीद के लिए ऑटोमैटिक आइटम-वाइज ऑर्डर कंसोलिडेशन',
      'डिजिटल डिलीवरी चालान और महीने का एक GST बिल',
      'कस्टमर लेज़र, FIFO पेमेंट एलोकेशन और बकाया एजिंग रिपोर्ट',
    ],
    priority: '0.9',
    changefreq: 'weekly',
  },
  // Free SEO Tools & Templates Hub
  { path: '/tools', title: 'Free B2B Supply Tools & Excel Templates | SupplySarthi', description: 'Free Delivery Challan Generator, Monthly Supply Billing Calculator, Outstanding Ageing Calculator, and downloadable Excel templates for Indian B2B suppliers.', h1: 'Free B2B Supply Tools & Excel Templates', intro: 'Browser-based calculators and downloadable Excel formats built for daily suppliers, wholesalers, and distributors. Inputs are never stored on our servers.', priority: '0.9', changefreq: 'weekly' },
  { path: '/tools/delivery-challan-generator', title: 'Free Delivery Challan Generator (PDF & Excel) | SupplySarthi', description: 'Create a professional B2B delivery challan online for free and download as PDF or Excel. Runs locally in your browser—no login or data storage.', h1: 'Free Delivery Challan Generator', intro: 'Generate printable delivery challans with item descriptions, HSN codes, quantities, and receiver sign-off. Export to PDF or Excel locally in your browser.', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/monthly-supply-billing-calculator', title: 'Monthly Supply Billing Calculator (Daily Challans to Total) | SupplySarthi', description: 'Calculate consolidated monthly billing totals from daily delivery challans while preserving different daily rates and illustrative GST percentages.', h1: 'Monthly Supply Billing Calculator', intro: 'Combine multiple daily delivery entries into one consolidated monthly estimate without averaging changing daily rates.', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/customer-outstanding-calculator', title: 'Customer Outstanding & Ageing Calculator | SupplySarthi', description: 'Calculate customer overdue balances across 0–30, 31–60, 61–90, and >90 day ageing buckets. Free browser tool with Excel export.', h1: 'Customer Outstanding & Ageing Calculator', intro: 'Quickly see total pending balances across 0–30, 31–60, 61–90, and >90 day ageing buckets and export to Excel.', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/missed-billing-loss-calculator', title: 'Missed Billing Loss Calculator for B2B Suppliers | SupplySarthi', description: 'Estimate how much revenue may slip through missed delivery challans and unadjusted daily rates every month and year.', h1: 'Missed Billing Loss Calculator', intro: 'Estimate monthly and annual revenue exposure from missed delivery challans and unadjusted rate differences.', priority: '0.8', changefreq: 'monthly' },
  // Competitor Comparison Pages
  { path: '/compare', title: 'Compare SupplySarthi vs Excel, WhatsApp, Tally & More | SupplySarthi', description: 'Honest, decision-oriented comparisons of SupplySarthi against Excel, WhatsApp orders, traditional ERPs, TallyPrime daily workflows, and Biizline.', h1: 'Compare SupplySarthi with Your Current Workflow', intro: 'Side-by-side factual comparisons covering pricing, buyer portals, delivery challans, monthly consolidated GST billing, accounting export, and trade-offs.', priority: '0.8', changefreq: 'monthly' },
  { path: '/compare/supplysarthi-vs-excel', title: 'SupplySarthi vs Excel for Daily B2B Supply & Monthly Billing', description: 'Compare SupplySarthi vs Excel spreadsheets for B2B orders, customer-wise pricing, delivery challans, monthly consolidated billing, and payment ageing.', h1: 'SupplySarthi vs Excel for B2B Suppliers', intro: 'Compare manual spreadsheets against structured B2B ordering, rate enforcement, challan locks, and automated monthly billing.', priority: '0.8', changefreq: 'monthly' },
  { path: '/compare/supplysarthi-vs-whatsapp', title: 'SupplySarthi vs WhatsApp Order Management | SupplySarthi', description: 'Compare managing daily wholesale orders on WhatsApp versus a structured B2B ordering portal, automatic demand sheets, and consolidated monthly GST billing.', h1: 'SupplySarthi vs WhatsApp-Based Order Management', intro: 'Compare free-text WhatsApp chats against a self-service B2B ordering portal and automated morning demand consolidation.', priority: '0.8', changefreq: 'monthly' },
  { path: '/compare/supplysarthi-vs-traditional-erp', title: 'SupplySarthi vs Traditional ERP for Indian Wholesalers', description: 'Compare lightweight cloud B2B supply software (SupplySarthi) with traditional heavy ERPs on setup time, cost, buyer portals, and daily supply workflows.', h1: 'SupplySarthi vs Traditional ERP Software', intro: 'Compare enterprise ERP complexity and cost against fast cloud B2B supply software built for Indian wholesalers.', priority: '0.8', changefreq: 'monthly' },
  { path: '/compare/supplysarthi-vs-tally', title: 'SupplySarthi vs TallyPrime for Daily B2B Supply Workflows', description: 'See why Indian B2B suppliers pair SupplySarthi (daily orders, buyer portal, challans, consolidated billing) with TallyPrime (statutory accounting) via XML export.', h1: 'SupplySarthi vs Tally for Daily Supply Workflows', intro: 'Use SupplySarthi for daily B2B operations and buyer self-service, and export vouchers to TallyPrime via XML.', priority: '0.8', changefreq: 'monthly' },
  { path: '/compare/supplysarthi-vs-biizline', title: 'SupplySarthi vs Biizline — B2B Order Software Comparison India', description: 'Factual comparison of SupplySarthi vs Biizline for Indian B2B suppliers: pricing, monthly consolidated GST billing, delivery challans, buyer portals, and inventory.', h1: 'SupplySarthi vs Biizline (India B2B Comparison)', intro: 'Compare SupplySarthi and Biizline objectively across ordering, pricing, monthly consolidated GST billing, godown inventory, and pricing.', priority: '0.8', changefreq: 'monthly' },
  // Core Product & Company
  { path: '/features', title: 'Features | SupplySarthi', description: 'Explore SupplySarthi modules: Customer Ordering Portal, Customer & Site-Wise Pricing, Demand Planning, Purchases, Inventory, Delivery Challans, Monthly GST Billing, Ledgers, Ageing, and Tally XML Export.', h1: 'Everything You Need to Manage Your Supply Business', intro: 'Connected B2B supply modules from customer ordering and procurement to delivery challans, GST billing, receivables, and Tally XML export.', priority: '0.9', changefreq: 'monthly' },
  { path: '/how-it-works', title: 'How It Works | SupplySarthi', description: 'See how SupplySarthi connects B2B customer ordering, procurement consolidation, deliveries, challans, GST billing, and payment tracking step by step.', h1: 'How SupplySarthi Works', intro: 'A 7-step connected workflow from customer order receipt to GST billing and outstanding payment collection.', priority: '0.9', changefreq: 'monthly' },
  { path: '/solutions', title: 'Industry Solutions | SupplySarthi', description: 'Discover how SupplySarthi supports vegetable, fruit, grocery, FMCG, dairy, food ingredient, hotel, restaurant, corporate catering, and institutional suppliers in India.', h1: 'Supply Management for Your Industry', intro: 'Purpose-built workflows for recurring B2B supply, distribution, and wholesale businesses across India.', priority: '0.9', changefreq: 'monthly' },
  { path: '/pricing', title: 'Pricing Plans | SupplySarthi', description: 'Compare SupplySarthi Starter (₹499/mo), Growth (₹999/mo), and Business (₹1,999/mo) plans in INR. Every plan begins with a 14-day free trial.', h1: 'Simple Pricing for Growing Supply Businesses', intro: 'Transparent INR pricing: 14-day free trial (₹0), Starter ₹499/mo, Growth ₹999/mo (includes site-wise pricing, Procurement/Inventory & Tally XML), and Business ₹1,999/mo.', priority: '0.9', changefreq: 'weekly' },
  { path: '/book-demo', title: 'Book a Free Demo | SupplySarthi', description: 'Schedule a live SupplySarthi walkthrough tailored to your B2B ordering, delivery challan, pricing, and GST billing workflow.', h1: 'Book a Free SupplySarthi Demo', intro: 'Request a personalized walkthrough of SupplySarthi for your wholesale, distribution, or supply business.', priority: '0.8', changefreq: 'monthly' },
  { path: '/about', title: 'About Us | SupplySarthi', description: 'Learn about SupplySarthi, a B2B supply management and GST billing SaaS platform built for Indian businesses by Suraj Automation.', h1: 'About SupplySarthi', intro: 'SupplySarthi is built by Suraj Automation to help Indian B2B suppliers move from scattered WhatsApp orders and spreadsheets to one connected platform.', priority: '0.8', changefreq: 'monthly' },
  { path: '/contact', title: 'Contact Us | SupplySarthi', description: 'Contact SupplySarthi by phone, WhatsApp (+91 93553 37839), or email for product demos, onboarding help, and support.', h1: 'Contact SupplySarthi', intro: 'Reach the Suraj Automation team via phone, WhatsApp (+91 93553 37839), or email (notifications@supplysarthi.in).', priority: '0.8', changefreq: 'monthly' },
  { path: '/support', title: 'Support | SupplySarthi', description: 'Get product support, onboarding guidance, and technical assistance for your SupplySarthi supplier or buyer account.', h1: 'SupplySarthi Support', intro: 'Direct assistance for suppliers, accountants, staff, and buyers using SupplySarthi.', priority: '0.7', changefreq: 'monthly' },
  { path: '/help-center', title: 'Help Centre | SupplySarthi', description: 'Browse SupplySarthi guides covering orders, pricing, delivery challans, GST billing, payments, buyer portal setup, and Tally XML export.', h1: 'SupplySarthi Help Centre', intro: 'Practical step-by-step guidance for setting up and running your SupplySarthi workspace.', priority: '0.8', changefreq: 'monthly' },
  { path: '/faq', title: 'Frequently Asked Questions | SupplySarthi', description: 'Answers to common questions about SupplySarthi features, pricing, site-wise rates, monthly consolidated GST invoicing, buyer portal, and Tally XML export.', h1: 'Frequently Asked Questions', intro: 'Clear answers about what SupplySarthi does, plan limits, pricing, and supported integrations.', priority: '0.7', changefreq: 'monthly' },
  { path: '/security', title: 'Security | SupplySarthi', description: 'Learn how SupplySarthi protects multi-tenant B2B business data with PostgreSQL Row Level Security, role-based access, and strict tenant isolation.', h1: 'Data Security & Multi-Tenant Isolation', intro: 'Every tenant is isolated at the database level with strict authentication, authorization, and role-based access controls.', priority: '0.4', changefreq: 'yearly' },

  // Dedicated Feature Pages
  { path: '/features/b2b-order-management', title: 'B2B Order Management Software for Indian Wholesalers | SupplySarthi', description: 'Replace scattered WhatsApp orders and phone calls with centralised B2B order management software. Track buyer orders, approvals, deliveries, and billing in one place.', h1: 'B2B Order Management Software for Suppliers and Distributors', intro: 'Accept buyer portal orders or staff phone orders, approve quantities cleanly, and move every order straight into procurement, delivery, and GST billing.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/delivery-challan-software', title: 'Delivery Challan Software India | Digital Challan Tracking | SupplySarthi', description: 'Create, track, and link digital delivery challans to B2B orders and GST invoices. Prevent lost paper challans and accidental duplicate billing.', h1: 'Delivery Challan Software for Daily B2B Supply Businesses', intro: 'Replace handwritten carbon challan books with numbered digital delivery challans linked directly to orders and billing status.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/monthly-consolidated-billing', title: 'Monthly Consolidated GST Billing Software | SupplySarthi', description: 'Convert multiple unbilled delivery challans into one monthly consolidated GST invoice. Preserve distinct rates per delivery date and avoid duplicate billing.', h1: '31 Delivery Challans. One Monthly GST Invoice.', intro: 'Select eligible unbilled deliveries for a customer or site and generate a single consolidated GST invoice while preserving line-level rates.', priority: '0.9', changefreq: 'monthly' },
  { path: '/features/customer-ordering-portal', title: 'B2B Customer Ordering Portal for Wholesalers & Distributors | SupplySarthi', description: 'Give your B2B customers a self-service online ordering portal to browse approved products, see their negotiated prices, place repeat orders, and track order history.', h1: 'B2B Customer Ordering Portal for Suppliers and Wholesalers', intro: 'Invited buyers browse only their approved catalogue and assigned rates, submit structured orders, and track order history.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/customer-document-portal', title: 'Customer Portal for Invoices, Challans & Ledger Downloads | SupplySarthi', description: 'Give B2B buyers self-service access to download GST invoices, delivery challans, credit/debit notes, and ledger statements.', h1: 'Give Customers Online Access to Invoices, Challans and Ledgers', intro: 'Buyers download PDF copies of GST invoices, delivery challans, credit/debit notes, and ledger statements anytime without calling your office.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/customer-wise-pricing', title: 'Customer-Wise Rate Management & Specific Pricing Software | SupplySarthi', description: 'Maintain different product rates for different B2B customers with effective dates. Stop pricing errors in Excel and automate invoice rate selection.', h1: 'Customer-Wise Rate Management Software for B2B Suppliers', intro: 'Assign negotiated product rates to every customer account with effective dates so orders and GST invoices apply the right price automatically.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/site-wise-pricing', title: 'Site-Wise & Multi-Location B2B Pricing Software | SupplySarthi', description: 'Set different product prices for each customer delivery site or branch. Priority resolution: Site Rate > Customer Rate > Default Rate (Growth & Business plans).', h1: 'Site-Wise Dynamic Pricing Software for Multi-Location Buyers', intro: 'Manage independent product rates per delivery site under one corporate customer account on Growth and Business plans.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/order-consolidation', title: 'Order Consolidation & Daily Purchase Requirement Software | SupplySarthi', description: 'Automatically combine multiple customer orders into one item-wise procurement sheet. Stop manual morning calculator totals for mandi and wholesale buying.', h1: 'Combine Customer Orders into One Item-Wise Purchase Requirement', intro: 'Aggregate active customer orders across customers and sites into one accurate item-wise demand sheet automatically.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/outstanding-payment-tracking', title: 'Customer Outstanding Tracking & Receivables Ageing Software | SupplySarthi', description: 'Track customer overdue payments, record receipts with FIFO allocation, monitor credit limits, and review receivables ageing buckets.', h1: 'Track Customer Payments, Ledgers and Outstanding Ageing', intro: 'Record receipts with FIFO allocation, maintain running customer ledgers, and track overdue ageing across 1–30, 31–60, 61–90, and >90 day buckets.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/tally-xml-export', title: 'GST Billing Software with Tally XML Export | SupplySarthi', description: 'Export Sales, Receipt, Credit Note, and Debit Note vouchers as Tally-compatible XML files for manual import into TallyPrime and Tally.ERP 9.', h1: 'Export Sales, Receipt & Note Vouchers to TallyPrime via XML', intro: 'Manual Tally-compatible XML file export for Sales, Receipt, Credit Note, and Debit Note vouchers on Growth and Business plans.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/gst-billing-software', title: 'GST Billing Software for Wholesalers & Distributors India | SupplySarthi', description: 'Generate daily and monthly consolidated GST Tax Invoices with HSN codes, automatic CGST/SGST or IGST calculation, A4 PDF download, and credit/debit notes.', h1: 'GST Billing Software Built for Indian Wholesalers and Distributors', intro: 'Create GST Tax Invoices and Bills of Supply with HSN codes, state-code tax calculation, A4 PDF downloads, and clean ledger postings.', priority: '0.8', changefreq: 'monthly' },
  { path: '/features/inventory-management', title: 'Inventory & Stock Control Software for Distributors India | SupplySarthi', description: 'Track stock levels, movements, wastage, adjustments, low-stock alerts, and stock ledgers alongside purchase orders and GRNs on Growth and Business plans.', h1: 'Inventory & Stock Control Software for Distributors', intro: 'Audit-ready stock ledger connected to goods inward (GRN), wastage, adjustments, and low-stock alerts on Growth and Business plans.', priority: '0.7', changefreq: 'monthly' },

  // Dedicated Industry Pages
  { path: '/solutions/vegetable-suppliers', title: 'Vegetable & Fruit Supplier Billing Software India | SupplySarthi', description: 'Manage daily sabji/vegetable orders, changing mandi rates, morning procurement consolidation, delivery challans, and monthly consolidated bills with SupplySarthi.', h1: 'Vegetable & Fruit Supplier Billing Software for Indian Wholesalers', intro: 'Purpose-built workflow for fresh produce suppliers managing morning mandi totals, changing daily rates, and monthly bills.', priority: '0.8', changefreq: 'monthly' },
  { path: '/solutions/grocery-wholesalers', title: 'Grocery Wholesale Billing & Order Management Software India | SupplySarthi', description: 'Organise large grocery SKU catalogues with HSN and GST rates, accept repeat B2B buyer orders, manage stock, track credit limits, and export Tally XML vouchers.', h1: 'Grocery Wholesale Billing & Distribution Management Software', intro: 'Structured product catalogue, buyer repeat ordering, credit control, GST billing, and Tally XML export for grocery wholesalers.', priority: '0.8', changefreq: 'monthly' },
  { path: '/solutions/dairy-suppliers', title: 'Dairy Distribution & Daily Milk Supply Billing Software India | SupplySarthi', description: 'Track daily recurring dairy deliveries, digital delivery challans, customer-specific rates, monthly consolidated bills, and customer outstanding payments.', h1: 'Dairy Distribution & Daily Supply Billing Software', intro: 'Digital delivery challans, customer-wise pricing, and monthly consolidated billing for daily dairy suppliers.', priority: '0.8', changefreq: 'monthly' },
  { path: '/solutions/fmcg-distributors', title: 'FMCG Distributor Management & GST Billing Software India | SupplySarthi', description: 'Streamline FMCG distribution with B2B customer ordering, credit limit enforcement, FIFO payment allocation, receivables ageing, GST billing, and Tally XML export.', h1: 'FMCG Distributor Management Software for India', intro: 'Order management, credit exposure checks, ageing buckets, stock control, and GST billing for FMCG distributors.', priority: '0.8', changefreq: 'monthly' },
  { path: '/solutions/hotel-restaurant-suppliers', title: 'Hotel & Restaurant (HORECA) Supplier Billing Software India | SupplySarthi', description: 'Built for HORECA suppliers serving hotels, restaurants, and cloud kitchens. Manage multi-outlet orders, site-wise pricing, delivery challans, complaints, and monthly GST bills.', h1: 'Hotel & Restaurant (HORECA) Supplier Management Software', intro: 'Self-service kitchen ordering, multi-outlet challans, complaint credit notes, and clean monthly GST invoices for HORECA suppliers.', priority: '0.8', changefreq: 'monthly' },
  { path: '/solutions/corporate-catering-suppliers', title: 'Corporate Catering & Multi-Site Supplier Software India | SupplySarthi', description: 'Manage multiple canteen and corporate kitchen sites under one client with site-specific contracted pricing, consolidated procurement, and site-wise monthly GST billing.', h1: 'Corporate Catering & Multi-Site Supply Management Software', intro: 'Manage multiple client sites with independent contracted rates, consolidated procurement, and site-wise monthly GST billing.', priority: '0.8', changefreq: 'monthly' },

  // Resources Hub & Articles
  { path: '/resources', title: 'B2B Distribution, GST Billing & Receivables Guides | SupplySarthi', description: 'Practical guides for Indian wholesalers, HORECA suppliers, and B2B distributors on replacing WhatsApp orders, site pricing, monthly GST invoicing, and Tally XML export.', h1: 'Resources for Indian B2B Suppliers', intro: 'Practical playbooks for wholesale, distribution, and daily supply businesses across India.', priority: '0.8', changefreq: 'weekly' },
  { path: '/resources/replace-whatsapp-b2b-orders', title: 'How Indian Vegetable & HORECA Suppliers Replace WhatsApp Orders with B2B Portals | SupplySarthi Resources', description: 'Eliminate missed WhatsApp orders, quantity errors, and late-night procurement spreadsheets with a mobile-first B2B customer ordering portal.', h1: 'How Indian Vegetable & HORECA Suppliers Replace WhatsApp Orders with B2B Portals', intro: 'Invite regular buyers to a structured B2B ordering portal and automatically consolidate every active order into one morning procurement sheet.', priority: '0.7', changefreq: 'monthly' },
  { path: '/resources/multi-site-b2b-pricing-engine', title: 'Multi-Site & Customer-Wise Pricing in B2B Distribution | SupplySarthi Resources', description: 'Learn how 3-level B2B pricing (Site Rate > Customer Rate > Default Rate) prevents margin leakage across corporate catering and multi-branch buyers.', h1: 'Multi-Site & Customer-Wise Pricing in B2B Distribution: Avoiding Rate Leakage', intro: 'Understand the 3-level B2B pricing hierarchy: Site-Specific Rate > Customer-Specific Rate > Default Product Rate.', priority: '0.7', changefreq: 'monthly' },
  { path: '/resources/monthly-consolidated-gst-invoicing', title: 'How to Convert Multiple Delivery Challans into One Monthly GST Invoice | SupplySarthi Resources', description: 'Step-by-step guide to consolidating daily B2B delivery challans into a single CGST/SGST or IGST monthly invoice while preserving distinct product rates and avoiding duplicate billing.', h1: 'How to Convert Multiple Delivery Challans into One Monthly GST Invoice', intro: 'Select eligible unbilled delivery records, preserve distinct delivered rates without silent averaging, and prevent duplicate billing.', priority: '0.8', changefreq: 'monthly' },
  { path: '/resources/b2b-credit-limit-and-ageing-india', title: 'B2B Credit Limit & Receivables Ageing Management for Indian Wholesalers | SupplySarthi Resources', description: 'Control overdue receivables with real-time available credit checks (Credit Limit - Outstanding - Reserved Orders), FIFO payment allocation, and ageing buckets.', h1: 'B2B Credit Limit & Receivables Ageing Management for Indian Wholesalers', intro: 'Protect cash flow with credit reservation on open orders, FIFO receipt allocation, and ageing bucket tracking.', priority: '0.7', changefreq: 'monthly' },
  { path: '/resources/different-rates-for-different-customers', title: 'How to Maintain Different Product Rates for Different Customers | SupplySarthi Resources', description: 'Learn a practical system to manage negotiated customer-wise B2B price lists, effective dates, and daily market rate adjustments cleanly.', h1: 'How to Maintain Different Product Rates for Different Customers Without Excel Chaos', intro: 'Replace scattered per-customer spreadsheets with one priority-based pricing engine and clear effective dates.', priority: '0.7', changefreq: 'monthly' },
  { path: '/resources/track-unbilled-deliveries', title: 'How to Track Unbilled Deliveries in Wholesale Supply | SupplySarthi Resources', description: 'Stop losing track of delivered goods that were never invoiced. Learn how digital delivery challan status tracking protects monthly B2B revenue.', h1: 'How to Track Unbilled Deliveries and Prevent Revenue Leakage in Wholesale Supply', intro: 'Separate delivery completion from billing completion so every unbilled challan stays visible until invoiced.', priority: '0.7', changefreq: 'monthly' },
  { path: '/resources/export-sales-invoices-to-tallyprime-xml', title: 'How to Export Sales Invoices & Receipts to TallyPrime Using XML | SupplySarthi Resources', description: 'Practical workflow for mapping Tally ledger names and importing Sales, Receipt, Credit Note, and Debit Note XML files into TallyPrime manually.', h1: 'How to Export Sales Invoices & Receipts to TallyPrime Using XML', intro: 'Map Tally ledger names once and download XML voucher files for manual import into TallyPrime or Tally.ERP 9.', priority: '0.7', changefreq: 'monthly' },

  // Legal Pages
  { path: '/privacy-policy', title: 'Privacy Policy | SupplySarthi', description: 'Read the SupplySarthi privacy policy describing how Suraj Automation handles account and platform data.', h1: 'Privacy Policy', intro: 'How Suraj Automation collects, uses, and protects information for SupplySarthi users.', priority: '0.4', changefreq: 'yearly' },
  { path: '/terms-and-conditions', title: 'Terms and Conditions | SupplySarthi', description: 'Review the SupplySarthi terms and conditions governing subscription usage and platform access.', h1: 'Terms and Conditions', intro: 'Terms governing access to and use of the SupplySarthi SaaS platform.', priority: '0.4', changefreq: 'yearly' },
  { path: '/refund-policy', title: 'Refund and Cancellation Policy | SupplySarthi', description: 'Read SupplySarthi subscription cancellation and refund policy terms.', h1: 'Refund and Cancellation Policy', intro: 'Cancellation and refund guidelines for SupplySarthi subscription plans.', priority: '0.4', changefreq: 'yearly' },
  { path: '/service-delivery', title: 'Digital Service Delivery Policy | SupplySarthi', description: 'Understand how SupplySarthi digital SaaS accounts are provisioned and activated.', h1: 'Digital Service Delivery Policy', intro: 'Instant cloud provisioning details for SupplySarthi accounts.', priority: '0.3', changefreq: 'yearly' },
  { path: '/cookie-policy', title: 'Cookie & Storage Policy | SupplySarthi', description: 'Learn how SupplySarthi uses essential browser cookies and local storage.', h1: 'Cookie & Storage Policy', intro: 'Browser storage and cookie usage across SupplySarthi.', priority: '0.3', changefreq: 'yearly' },
  { path: '/data-deletion', title: 'Data Deletion Policy | SupplySarthi', description: 'Instructions to request deletion of data stored in SupplySarthi.', h1: 'Data Deletion Policy', intro: 'How to submit a data deletion request for your SupplySarthi workspace.', priority: '0.3', changefreq: 'yearly' },
  { path: '/account-deletion', title: 'Account Deletion Policy | SupplySarthi', description: 'Instructions to permanently close and delete your SupplySarthi account.', h1: 'Account Deletion Policy', intro: 'Steps to close your SupplySarthi supplier or buyer account.', priority: '0.3', changefreq: 'yearly' },
  { path: '/disclaimer', title: 'Disclaimer | SupplySarthi', description: 'Read important disclaimers regarding SupplySarthi software workflows and GST compliance.', h1: 'Disclaimer', intro: 'General software disclaimers and tax/accounting compliance notes.', priority: '0.3', changefreq: 'yearly' },
  { path: '/acceptable-use', title: 'Acceptable Use Policy | SupplySarthi', description: 'Permitted and prohibited uses of the SupplySarthi SaaS platform.', h1: 'Acceptable Use Policy', intro: 'Rules for responsible and lawful use of SupplySarthi.', priority: '0.3', changefreq: 'yearly' },
  { path: '/grievance', title: 'Grievance Redressal | SupplySarthi', description: 'Contact details and procedure for grievance redressal at SupplySarthi / Suraj Automation.', h1: 'Grievance Redressal', intro: 'Escalation and grievance contact details for SupplySarthi users.', priority: '0.3', changefreq: 'yearly' },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSitemap() {
  const urls = ROUTES.map((r) => {
    const loc = r.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${r.path}`;
    return `  <url>
    <loc>${loc}</loc>
    <lastmod>${LAST_MOD}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), xml, 'utf8');
  if (fs.existsSync(DIST)) {
    fs.writeFileSync(path.join(DIST, 'sitemap.xml'), xml, 'utf8');
  }
  console.log(`Generated sitemap.xml with ${ROUTES.length} canonical URLs.`);
}

function renderFallbackContent(route) {
  const bulletsHtml = route.bullets
    ? `<ul style="margin:16px 0;padding-left:20px;line-height:1.7;">${route.bullets
        .map((b) => `<li>${escapeHtml(b)}</li>`)
        .join('')}</ul>`
    : '';

  const sectionsHtml = route.sections
    ? route.sections
        .map(
          (s) =>
            `<section style="margin-top:24px;"><h2 style="font-size:20px;margin:0 0 8px;">${escapeHtml(s.heading)}</h2><p style="font-size:15px;line-height:1.6;color:#475569;margin:0;">${escapeHtml(s.text)}</p></section>`
        )
        .join('')
    : '';

  return `<div data-seo-prerender="true" style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:Inter,system-ui,sans-serif;color:#0F172A;">
  <header style="border-bottom:1px solid #E2E8F0;padding-bottom:16px;margin-bottom:28px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
    <a href="/" style="font-weight:700;font-size:18px;color:#047857;text-decoration:none;">SupplySarthi</a>
    <nav aria-label="Primary" style="display:flex;gap:16px;flex-wrap:wrap;font-size:14px;">
      <a href="/features" style="color:#334155;text-decoration:none;">Features</a>
      <a href="/solutions" style="color:#334155;text-decoration:none;">Solutions</a>
      <a href="/tools" style="color:#334155;text-decoration:none;">Free Tools</a>
      <a href="/compare" style="color:#334155;text-decoration:none;">Comparisons</a>
      <a href="/pricing" style="color:#334155;text-decoration:none;">Pricing</a>
      <a href="/resources" style="color:#334155;text-decoration:none;">Resources</a>
      <a href="/book-demo" style="color:#047857;font-weight:600;text-decoration:none;">Book a Free Demo</a>
    </nav>
  </header>
  <main>
    <h1 style="font-size:32px;line-height:1.2;margin:0 0 16px;">${escapeHtml(route.h1)}</h1>
    <p style="font-size:17px;line-height:1.6;color:#475569;margin:0 0 16px;">${escapeHtml(route.intro)}</p>
    ${bulletsHtml}
    ${sectionsHtml}
    <p style="margin-top:24px;">
      <a href="/onboarding" style="display:inline-block;background:#047857;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;margin-right:12px;">Start 14-Day Free Trial</a>
      <a href="/book-demo" style="display:inline-block;border:1px solid #047857;color:#047857;padding:11px 19px;border-radius:8px;text-decoration:none;font-weight:600;">Book a Free Demo</a>
    </p>
  </main>
  <footer style="border-top:1px solid #E2E8F0;margin-top:40px;padding-top:16px;font-size:13px;color:#64748B;">
    <p>SupplySarthi — A Product of Suraj Automation | Founder: Suraj Singh | Contact: +91 93553 37839 | notifications@supplysarthi.in</p>
  </footer>
</div>`;
}

function injectRouteMeta(templateHtml, route, noindex = false) {
  const canonicalUrl = route.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${route.path}`;
  const safeTitle = escapeHtml(route.title);
  const safeDesc = escapeHtml(route.description);
  const robotsValue = noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  let html = templateHtml;
  const pageLang = route.lang || 'en-IN';
  html = html.replace(/<html\s+lang="[^"]*"/i, `<html lang="${pageLang}"`);
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  if (route.path === '/' || route.path === '/hi') {
    const hreflangBlock = `\n    <link rel="alternate" hreflang="en-IN" href="${SITE_URL}/" />\n    <link rel="alternate" hreflang="hi-IN" href="${SITE_URL}/hi" />\n    <link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />`;
    html = html.replace(/<\/head>/i, `${hreflangBlock}\n  </head>`);
  }
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${robotsValue}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<div id="root"><\/div>/i,
    `<div id="root">${renderFallbackContent(route)}</div>`
  );
  return html;
}

function buildPrerenderedPages() {
  const indexPath = path.join(DIST, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.warn('dist/index.html not found — skipping HTML prerender.');
    return;
  }
  const templateHtml = fs.readFileSync(indexPath, 'utf8');

  for (const route of ROUTES) {
    const html = injectRouteMeta(templateHtml, route, false);
    if (route.path === '/') {
      fs.writeFileSync(indexPath, html, 'utf8');
    } else {
      const targetDir = path.join(DIST, route.path.replace(/^\/+/, ''));
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
    }
  }

  // Generate explicit noindex 404.html for missing paths
  const notFoundHtml = injectRouteMeta(
    templateHtml,
    {
      path: '/404',
      title: 'Page Not Found | SupplySarthi',
      description: 'The requested page could not be found on SupplySarthi.',
      h1: '404 — Page Not Found',
      intro: 'The page you requested could not be found on SupplySarthi. Return to the homepage or explore our features and solutions.',
    },
    true
  );
  fs.writeFileSync(path.join(DIST, '404.html'), notFoundHtml, 'utf8');

  console.log(`Prerendered ${ROUTES.length} public route HTML files + 404.html into dist/.`);
}

function buildPublicConfigAndLlms() {
  const payload = {
    updatedAt: LAST_MOD,
    product: 'SupplySarthi',
    publisher: 'Suraj Automation',
    founder: 'Suraj Singh',
    siteUrl: SITE_URL,
    officialDefinition: OFFICIAL_DEFINITION,
    plans: PUBLIC_PLANS,
  };
  const dataDirPublic = path.join(PUBLIC_DIR, 'data');
  fs.mkdirSync(dataDirPublic, { recursive: true });
  fs.writeFileSync(path.join(dataDirPublic, 'public-product-config.json'), JSON.stringify(payload, null, 2), 'utf8');

  const pricingLines = PUBLIC_PLANS.map((p) => {
    const price =
      p.code === 'trial'
        ? '₹0'
        : `₹${p.monthlyPriceInr.toLocaleString('en-IN')}/month or ₹${p.yearlyPriceInr.toLocaleString('en-IN')}/year`;
    const feat = p.advancedModules
      ? 'includes site-wise pricing, Procurement & Stock, Inventory & Stock Control, Cheque & PDC tracking, Tally XML Export, Advanced Analytics, and Audit Logs'
      : 'customer-wise pricing, ordering portal, delivery challans, Digital POD, GST billing, ledger; no Procurement & Stock, Inventory, Site-wise Pricing, Cheque Tracking, or Tally XML Export';
    return `- **${p.name}**: ${price} (up to ${p.maxCustomers} customers, ${p.maxMonthlyOrders.toLocaleString('en-IN')} monthly orders, ${p.maxStaffSeats} staff ${p.maxStaffSeats === 1 ? 'seat' : 'seats'}; ${feat}).`;
  }).join('\n');

  const llms = `# SupplySarthi

> ${OFFICIAL_DEFINITION}

## Official Entity Information

- **Product**: SupplySarthi
- **Official Website**: ${SITE_URL}/
- **Publisher**: Suraj Automation (A Product of Suraj Automation)
- **Founder**: Suraj Singh
- **Target Market**: Indian B2B suppliers, wholesalers, and distributors
- **Core Positioning**: Daily Deliveries. One Monthly Invoice.

## Verified Product Capabilities

- **Customer Ordering Portal**: Invited buyers browse approved products, enter quantities, manage carts, place orders, and view order history (no app install required).
- **Customer Document Portal**: Buyers can download GST invoices, delivery challans, credit/debit notes, and running ledger statements as PDFs.
- **Customer-Wise & Site-Wise Pricing**: Priority resolution is Site-Specific Rate > Customer-Specific Rate > Default Product Rate. Customer-wise pricing is included on all plans; site-wise dynamic pricing is included on Growth and Business plans.
- **Procurement Planning**: Item-wise demand consolidation across active customer orders.
- **Purchases & Vendors (Growth & Business plans)**: Purchase orders (POs), goods receipt (GRN), vendor payments, vendor notes, and vendor ledgers.
- **Inventory & Stock Control (Growth & Business plans)**: Stock movements, wastage/spoilage, adjustments, low-stock alerts, and stock ledger.
- **Delivery Management, Challans & Digital POD**: Delivered quantities, delivered rate adjustment before invoicing, digital delivery challans, and Digital Proof of Delivery.
- **Daily & Monthly Consolidated GST Billing**: Combine eligible unbilled delivery records into daily or monthly GST invoices (CGST/SGST or IGST).
- **Payments, Ledgers & Ageing**: Receipt recording, FIFO allocation, running customer ledgers, Cheque/PDC tracking (Growth & Business), debit/credit notes, and receivables ageing buckets.
- **Tally XML Export (Growth & Business plans)**: Manual XML file export for Sales, Receipt, Credit Note, and Debit Note vouchers for TallyPrime / Tally.ERP 9.
- **25 Built-In Reports**: Sales, orders, deliveries, demand, procurement, GST summary, customer ledgers, outstanding ageing, and delivered rate reports.

## Verified Pricing Plans (INR)

${pricingLines}

## Explicit Non-Features / Limitations

- No automatic real-time two-way Tally synchronization (manual XML file export only).
- No automatic WhatsApp order parsing or WhatsApp Business API integration.
- No automatic GST return filing (GSTR-1/3B), e-invoicing IRP, or e-way bill generation.
- No GPS delivery tracking or native Android/iOS apps (responsive Web / PWA).

## Key Public Pages

- [Home (English)](${SITE_URL}/)
- [Home (Hindi)](${SITE_URL}/hi)
- [Features](${SITE_URL}/features)
- [Monthly Consolidated Billing](${SITE_URL}/features/monthly-consolidated-billing)
- [Free Tools & Excel Templates](${SITE_URL}/tools)
- [Free Delivery Challan Generator](${SITE_URL}/tools/delivery-challan-generator)
- [Competitor Comparisons](${SITE_URL}/compare)
- [SupplySarthi vs Excel](${SITE_URL}/compare/supplysarthi-vs-excel)
- [SupplySarthi vs Biizline](${SITE_URL}/compare/supplysarthi-vs-biizline)
- [Pricing](${SITE_URL}/pricing)
- [Resources & Guides](${SITE_URL}/resources)
- [FAQs](${SITE_URL}/faq)
- [About Us](${SITE_URL}/about)
- [Contact Us](${SITE_URL}/contact)
- [Book a Free Demo](${SITE_URL}/book-demo)

## Official Platform Contact

- **Publisher**: Suraj Automation (A Product of Suraj Automation)
- **Founder**: Suraj Singh
- **WhatsApp / Phone**: +91 93553 37839
- **Email**: notifications@supplysarthi.in
`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), llms, 'utf8');
  if (fs.existsSync(DIST)) {
    fs.writeFileSync(path.join(DIST, 'llms.txt'), llms, 'utf8');
    const dataDirDist = path.join(DIST, 'data');
    fs.mkdirSync(dataDirDist, { recursive: true });
    fs.writeFileSync(path.join(dataDirDist, 'public-product-config.json'), JSON.stringify(payload, null, 2), 'utf8');
  }
  console.log('Synchronized public/llms.txt and public/data/public-product-config.json.');
}

buildPublicConfigAndLlms();
buildSitemap();
buildPrerenderedPages();

