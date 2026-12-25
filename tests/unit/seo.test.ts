import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { SEO_ARTICLES } from '@/marketing/ResourcesPage';
import { COMPARE_PAGES } from '@/pages/compare/compareData';
import { FEATURE_PAGES } from '@/pages/seo/featurePagesData';
import { INDUSTRY_PAGES } from '@/pages/seo/industryPagesData';
import { buildCoreEntityGraph, generateLlmsTxt } from '@/config/publicSeoConfig';
import { isProtectedRoute, sanitizeSafeUrl, sanitizeSeoText } from '@/config/seoStore';
import { INITIAL_PLANS } from '@/services/seedData';

describe('SupplySarthi — Technical SEO, Structured Data & Private Route Protection', () => {
  it('robots.txt allows public pages and AI search crawlers while protecting private SaaS routes', () => {
    const robots = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf8');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('User-agent: OAI-SearchBot');
    expect(robots).toContain('User-agent: ChatGPT-User');
    expect(robots).toContain('User-agent: PerplexityBot');
    expect(robots).toContain('Disallow: /app');
    expect(robots).toContain('Disallow: /buyer');
    expect(robots).toContain('Disallow: /platform');
    expect(robots).toContain('Disallow: /auth');
    expect(robots).toContain('Sitemap: https://supplysarthi.in/sitemap.xml');
  });

  it('sitemap.xml includes public landing, feature, industry, resource, and legal URLs with lastmod', () => {
    const sitemap = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<urlset');
    expect(sitemap).toContain('<lastmod>');
    expect(sitemap).toContain('/resources');
    for (const feat of FEATURE_PAGES) {
      expect(sitemap).toContain(feat.path);
    }
    for (const ind of INDUSTRY_PAGES) {
      expect(sitemap).toContain(ind.path);
    }
    for (const art of SEO_ARTICLES) {
      expect(sitemap).toContain(`/resources/${art.slug}`);
    }
    expect(sitemap).not.toContain('/app');
    expect(sitemap).not.toContain('/buyer');
    expect(sitemap).not.toContain('/platform');
    expect(sitemap).not.toContain('/login');
  });

  it('index.html has en-IN lang, canonical, OG/Twitter images, and accurate JSON-LD without Starter Tally claim', () => {
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('lang="en-IN"');
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:image"');
    expect(html).not.toContain('name="keywords"');

    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(jsonLdMatch).not.toBeNull();
    const parsed = JSON.parse(jsonLdMatch![1]);
    expect(parsed['@graph'].some((n: { '@type': string }) => n['@type'] === 'WebSite')).toBe(true);
    expect(parsed['@graph'].some((n: { '@type': string }) => n['@type'] === 'Organization')).toBe(true);
    const software = parsed['@graph'].find((n: { '@type': string }) => n['@type'] === 'SoftwareApplication');
    expect(software).toBeDefined();
    expect(software.offers.length).toBeGreaterThanOrEqual(6);
    const starterOffer = software.offers.find((o: { name: string }) => o.name === 'Starter Plan (Monthly)');
    expect(starterOffer.price).toBe('499');
    expect(starterOffer.description).toContain('require Growth or Business');
  });

  it('provides llms.txt for AI search discoverability with accurate pricing and limitations', () => {
    const llms = fs.readFileSync(path.resolve(process.cwd(), 'public/llms.txt'), 'utf8');
    expect(llms).toContain('# SupplySarthi');
    expect(llms).toContain('₹499/month');
    expect(llms).toContain('₹999/month');
    expect(llms).toContain('₹1,999/month');
    expect(llms).toContain('Tally XML Export (Growth & Business plans)');
    expect(llms).toContain('No automatic real-time two-way Tally synchronization');
  });

  it('publishes unique resource articles, feature pages, and industry pages with valid metadata', () => {
    expect(SEO_ARTICLES.length).toBeGreaterThanOrEqual(7);
    expect(new Set(SEO_ARTICLES.map((a) => a.title)).size).toBe(SEO_ARTICLES.length);
    expect(new Set(SEO_ARTICLES.map((a) => a.metaDescription)).size).toBe(SEO_ARTICLES.length);

    expect(FEATURE_PAGES.length).toBe(12);
    expect(new Set(FEATURE_PAGES.map((f) => f.title)).size).toBe(FEATURE_PAGES.length);
    expect(new Set(FEATURE_PAGES.map((f) => f.h1)).size).toBe(FEATURE_PAGES.length);

    expect(INDUSTRY_PAGES.length).toBe(6);
    expect(new Set(INDUSTRY_PAGES.map((i) => i.title)).size).toBe(INDUSTRY_PAGES.length);
    expect(new Set(INDUSTRY_PAGES.map((i) => i.h1)).size).toBe(INDUSTRY_PAGES.length);

    expect(COMPARE_PAGES.length).toBe(5);
    expect(new Set(COMPARE_PAGES.map((c) => c.title)).size).toBe(COMPARE_PAGES.length);
  });

  it('synchronizes JSON-LD entity graph and llms.txt from public plans with zero private data', () => {
    const graph = buildCoreEntityGraph({ plans: INITIAL_PLANS, sameAs: ['https://linkedin.com/company/example'] });
    expect(graph.some((n) => n['@type'] === 'Person' && n.name === 'Suraj Singh')).toBe(true);
    expect(graph.some((n) => n['@type'] === 'Organization' && n.name === 'Suraj Automation')).toBe(true);

    const llms = generateLlmsTxt(INITIAL_PLANS);
    expect(llms).toContain('Suraj Singh');
    expect(llms).toContain('₹499/month');
    expect(llms).toContain('₹999/month');
    expect(llms).toContain('₹1,999/month');
    expect(llms).not.toContain('service_role');
  });

  it('includes Claude-SearchBot in robots.txt and protects private SEO routes & sanitizes inputs', () => {
    const robots = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf8');
    expect(robots).toContain('User-agent: Claude-SearchBot');
    expect(robots).toContain('Disallow: /login');
    expect(robots).toContain('Disallow: /onboarding');

    expect(isProtectedRoute('/app/orders')).toBe(true);
    expect(isProtectedRoute('/platform/seo')).toBe(true);
    expect(isProtectedRoute('/pricing')).toBe(false);
    expect(sanitizeSeoText('<script>alert(1)</script>Hello <b>World</b>')).toBe('Hello World');
    expect(sanitizeSafeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeSafeUrl('https://supplysarthi.in/about')).toBe('https://supplysarthi.in/about');
  });
});
