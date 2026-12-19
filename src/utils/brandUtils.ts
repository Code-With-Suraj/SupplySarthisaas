import { BRAND } from '@/config/brand';

/**
 * Returns the standardized dynamic copyright line for Suraj Automation.
 */
export function getCopyrightText(year: number = new Date().getFullYear()): string {
  return `© ${year} ${BRAND.companyName}. All rights reserved.`;
}

/**
 * Returns the canonical URL for a public route path using the verified site URL.
 */
export function getCanonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (normalized === '/') return `${BRAND.siteUrl}/`;
  return `${BRAND.siteUrl}${normalized.replace(/\/+$/, '')}`;
}

/**
 * Returns the formatted product attribution string.
 */
export function getBrandAttribution(): string {
  return BRAND.brandAttribution;
}

