import { useEffect } from 'react';
import { BRAND } from '@/config/brand';
import { getCanonicalUrl } from '@/utils/brandUtils';

export interface PageSEOProps {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  type?: 'website' | 'article';
  image?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Updates document metadata, canonical URL, Open Graph tags, robots directives,
 * and optional page-scoped JSON-LD structured data.
 */
export function PageSEO({
  title,
  description,
  path,
  noindex = false,
  type = 'website',
  image = `${BRAND.siteUrl}/og-image.png`,
  jsonLd,
}: PageSEOProps) {
  const fullTitle = title.includes(BRAND.productName) ? title : `${title} | ${BRAND.productName}`;
  const canonicalUrl = getCanonicalUrl(path);

  useEffect(() => {
    document.title = fullTitle;
    upsertMeta('name', 'description', description);
    upsertMeta(
      'name',
      'robots',
      noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    upsertCanonical(canonicalUrl);

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', BRAND.productName);
    upsertMeta('property', 'og:locale', BRAND.locale);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', image);
    upsertMeta('property', 'og:image:alt', fullTitle);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', image);
  }, [fullTitle, description, canonicalUrl, noindex, type, image]);

  useEffect(() => {
    if (!jsonLd) return;
    const scriptId = `ss-page-jsonld-${path.replace(/[^a-z0-9]/gi, '-') || 'home'}`;
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      ...(Array.isArray(jsonLd) ? { '@graph': jsonLd } : jsonLd),
    });

    return () => {
      script?.remove();
    };
  }, [jsonLd, path]);

  return null;
}

