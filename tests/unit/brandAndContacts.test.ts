import { describe, expect, it } from 'vitest';
import { BRAND } from '@/config/brand';
import {
  EMAIL_SUBJECTS,
  getBusinessEnquiryUrl,
  getCallUrl,
  getDemoRequestUrl,
  getPricingEnquiryUrl,
  getSubjectEmailUrl,
  getSupportEmailUrl,
  getSupportRequestUrl,
  getUpgradeAssistanceUrl,
  getWhatsAppUrl,
} from '@/utils/contactLinks';
import { getBrandAttribution, getCanonicalUrl, getCopyrightText } from '@/utils/brandUtils';

describe('Centralized Brand & Contact Configuration', () => {
  it('exposes official Suraj Automation / SupplySarthi brand details', () => {
    expect(BRAND.companyName).toBe('Suraj Automation');
    expect(BRAND.productName).toBe('SupplySarthi');
    expect(BRAND.brandAttribution).toBe('A Product of Suraj Automation');
    expect(BRAND.contact.phoneDisplay).toBe('+91 93553 37839');
    expect(BRAND.contact.phoneE164).toBe('+919355337839');
    expect(BRAND.contact.whatsappNumber).toBe('919355337839');
    expect(BRAND.contact.email).toBe('notifications@supplysarthi.in');
    expect(BRAND.links.phone).toBe('tel:+919355337839');
    expect(BRAND.links.email).toBe('mailto:notifications@supplysarthi.in');
    expect(BRAND.links.whatsapp).toBe('https://wa.me/919355337839');
  });

  it('generates properly encoded WhatsApp URLs with no spaces in destination', () => {
    expect(getWhatsAppUrl()).toBe('https://wa.me/919355337839');
    const url = getWhatsAppUrl('Hello & Welcome');
    expect(url).toBe('https://wa.me/919355337839?text=Hello%20%26%20Welcome');
    expect(getSupportRequestUrl('GST Invoicing')).toContain('https://wa.me/919355337839?text=');
    expect(getSupportRequestUrl('GST Invoicing')).toContain(encodeURIComponent('GST Invoicing'));
    expect(getBusinessEnquiryUrl('Pricing')).toContain('https://wa.me/919355337839?text=');
    expect(getPricingEnquiryUrl('Growth')).toContain(encodeURIComponent('Growth'));
    expect(getUpgradeAssistanceUrl('Business')).toContain(encodeURIComponent('Business'));
    const demoUrl = getDemoRequestUrl({
      name: 'Rajesh',
      businessName: 'Fresh Co',
      industry: 'Vegetables',
      mobile: '9811111111',
      preferredDate: '2026-12-20',
      preferredTime: '11:00 AM - 12:00 PM IST',
      interestedPlan: 'Growth',
    });
    expect(demoUrl).toContain('https://wa.me/919355337839?text=');
    expect(decodeURIComponent(demoUrl)).toContain('Please confirm an available demo slot.');
  });

  it('generates click-to-call and encoded mailto URLs', () => {
    expect(getCallUrl()).toBe('tel:+919355337839');
    expect(getSupportEmailUrl()).toBe('mailto:notifications@supplysarthi.in');
    const mail = getSubjectEmailUrl('data_deletion', 'Request body');
    expect(mail).toContain('mailto:notifications@supplysarthi.in?');
    expect(mail).toContain(encodeURIComponent(EMAIL_SUBJECTS.data_deletion));
    expect(mail).not.toContain('+');
  });

  it('generates dynamic copyright, attribution, and canonical URLs', () => {
    expect(getCopyrightText(2026)).toBe('© 2026 Suraj Automation. All rights reserved.');
    expect(getBrandAttribution()).toBe('A Product of Suraj Automation');
    expect(getCanonicalUrl('/')).toBe('https://supplysarthi.in/');
    expect(getCanonicalUrl('/privacy-policy')).toBe('https://supplysarthi.in/privacy-policy');
    expect(getCanonicalUrl('about/')).toBe('https://supplysarthi.in/about');
  });
});

