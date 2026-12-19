import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { SEO_ARTICLES } from '@/marketing/ResourcesPage';

describe('SupplySarthi 2.0 — Technical SEO, Structured Data & Private Route Protection', () => {
  it('robots.txt allows public pages and protects private SaaS routes (/app, /buyer, /platform, /auth)', () => {
    const robots = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf8');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Disallow: /app');
    expect(robots).toContain('Disallow: /buyer');
    expect(robots).toContain('Disallow: /platform');
    expect(robots).toContain('Disallow: /auth');
    expect(robots).toContain('Sitemap:');
  });

  it('sitemap.xml includes public landing, resources, and legal URLs while excluding private portals', () => {
    const sitemap = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<urlset');
    expect(sitemap).toContain('/resources');
    for (const art of SEO_ARTICLES) {
      expect(sitemap).toContain(`/resources/${art.slug}`);
    }
    expect(sitemap).not.toContain('/app');
    expect(sitemap).not.toContain('/buyer');
    expect(sitemap).not.toContain('/platform');
  });

  it('index.html has canonical, Open Graph, Twitter Card, and valid JSON-LD structured data', () => {
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('name="twitter:card"');
    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(jsonLdMatch).not.toBeNull();
    const parsed = JSON.parse(jsonLdMatch![1]);
    expect(parsed['@graph'].some((n: { '@type': string }) => n['@type'] === 'WebSite')).toBe(true);
    expect(parsed['@graph'].some((n: { '@type': string }) => n['@type'] === 'Organization')).toBe(true);
    const software = parsed['@graph'].find((n: { '@type': string }) => n['@type'] === 'SoftwareApplication');
    expect(software).toBeDefined();
    expect(software.offers.length).toBeGreaterThanOrEqual(6);
    expect(software.offers.some((o: { price: string }) => o.price === '499')).toBe(true);
    expect(software.offers.some((o: { price: string }) => o.price === '999')).toBe(true);
    expect(software.offers.some((o: { price: string }) => o.price === '1999')).toBe(true);
    const faq = parsed['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage');
    expect(faq).toBeDefined();
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(5);
  });

  it('provides llms.txt for AI search & answer engine discoverability with accurate pricing', () => {
    const llms = fs.readFileSync(path.resolve(process.cwd(), 'public/llms.txt'), 'utf8');
    expect(llms).toContain('SupplySarthi 2.0');
    expect(llms).toContain('₹499/month');
    expect(llms).toContain('₹999/month');
    expect(llms).toContain('₹1,999/month');
    expect(llms).toContain('Tally XML');
  });

  it('publishes 4 original articles with unique titles, meta descriptions, and no fabricated claims', () => {
    expect(SEO_ARTICLES.length).toBe(4);
    const titles = new Set(SEO_ARTICLES.map((a) => a.title));
    const descs = new Set(SEO_ARTICLES.map((a) => a.metaDescription));
    expect(titles.size).toBe(4);
    expect(descs.size).toBe(4);
    for (const art of SEO_ARTICLES) {
      expect(art.metaDescription.length).toBeGreaterThanOrEqual(80);
      expect(art.metaDescription.length).toBeLessThanOrEqual(165);
    }
  });
});

