import { useEffect } from 'react';
import { BRAND } from '@/config/brand';
import { isProtectedRoute, useSeoStore } from '@/config/seoStore';
import { getCanonicalUrl } from '@/utils/brandUtils';

export interface HrefLangLink {
  hrefLang: string;
  href: string;
}

export interface PageSEOProps {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  type?: 'website' | 'article';
  image?: string;
  lang?: string;
  alternates?: HrefLangLink[];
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
 * Updates document metadata, canonical URL, hreflang links, Open Graph tags,
 * robots directives, verification tags, and optional page-scoped JSON-LD structured data.
 * Reads safe Super Admin SEO overrides for eligible public routes only.
 */
export function PageSEO({
  title,
  description,
  path,
  noindex = false,
  type = 'website',
  image = `${BRAND.siteUrl}/og-image.png`,
  lang = 'en-IN',
  alternates,
  jsonLd,
}: PageSEOProps) {
  const override = useSeoStore((s) => (isProtectedRoute(path) ? undefined : s.overrides[path]));
  const verification = useSeoStore((s) => s.verification);

  const effectiveTitle = override?.title || title;
  const effectiveDescription = override?.description || description;
  const effectiveOgTitle = override?.ogTitle || effectiveTitle;
  const effectiveOgDesc = override?.ogDescription || effectiveDescription;
  const effectiveImage = override?.ogImage || image;
  const effectiveNoindex = isProtectedRoute(path) ? true : noindex || Boolean(override?.noindex);

  const fullTitle = effectiveTitle.includes(BRAND.productName)
    ? effectiveTitle
    : `${effectiveTitle} | ${BRAND.productName}`;
  const fullOgTitle = effectiveOgTitle.includes(BRAND.productName)
    ? effectiveOgTitle
    : `${effectiveOgTitle} | ${BRAND.productName}`;
  const canonicalUrl = getCanonicalUrl(path);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = fullTitle;
    upsertMeta('name', 'description', effectiveDescription);
    upsertMeta(
      'name',
      'robots',
      effectiveNoindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    upsertCanonical(canonicalUrl);

    if (verification.gscVerificationMeta) {
      upsertMeta('name', 'google-site-verification', verification.gscVerificationMeta);
    }
    if (verification.bingVerificationMeta) {
      upsertMeta('name', 'msvalidate.01', verification.bingVerificationMeta);
    }

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', BRAND.productName);
    upsertMeta('property', 'og:locale', lang.replace('-', '_'));
    upsertMeta('property', 'og:title', fullOgTitle);
    upsertMeta('property', 'og:description', effectiveOgDesc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', effectiveImage);
    upsertMeta('property', 'og:image:alt', fullOgTitle);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullOgTitle);
    upsertMeta('name', 'twitter:description', effectiveOgDesc);
    upsertMeta('name', 'twitter:image', effectiveImage);

    // Manage hreflang links cleanly per page
    document.querySelectorAll('link[data-ss-hreflang="true"]').forEach((n) => n.remove());
    if (alternates && alternates.length > 0) {
      for (const alt of alternates) {
        const link = document.createElement('link');
        link.rel = 'alternate';
        link.hreflang = alt.hrefLang;
        link.href = alt.href;
        link.setAttribute('data-ss-hreflang', 'true');
        document.head.appendChild(link);
      }
    }
  }, [
    fullTitle,
    fullOgTitle,
    effectiveDescription,
    effectiveOgDesc,
    canonicalUrl,
    effectiveNoindex,
    type,
    effectiveImage,
    lang,
    alternates,
    verification.gscVerificationMeta,
    verification.bingVerificationMeta,
  ]);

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

