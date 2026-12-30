import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BRAND } from '@/config/brand';

export interface SeoPageOverride {
  path: string;
  title?: string;
  description?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  noindex?: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface SeoSocialProfiles {
  linkedin?: string;
  youtube?: string;
  instagram?: string;
  x?: string;
  facebook?: string;
}

export interface SeoVerificationConfig {
  gscVerificationMeta?: string;
  bingVerificationMeta?: string;
  ga4MeasurementId?: string;
  indexNowKey?: string;
}

export interface SeoAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  summary: string;
}

export const PROTECTED_NOINDEX_PREFIXES = ['/app', '/buyer', '/platform', '/auth', '/login', '/onboarding'];

export function isProtectedRoute(path: string): boolean {
  return PROTECTED_NOINDEX_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

/**
 * Strips HTML tags, script payloads, and unsafe control characters from SEO metadata fields.
 */
export function sanitizeSeoText(value: string, maxLength = 200): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Allows only https:// or http:// URLs for sameAs profiles and OG images.
 */
export function sanitizeSafeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return `${BRAND.siteUrl}${trimmed}`;
  if (/^https?:\/\/[a-z0-9.-]+/i.test(trimmed)) {
    return trimmed.slice(0, 300);
  }
  return '';
}

interface SeoStoreState {
  overrides: Record<string, SeoPageOverride>;
  socialProfiles: SeoSocialProfiles;
  verification: SeoVerificationConfig;
  authorName: string;
  authorBio: string;
  lastLlmsRefreshAt: string;
  auditLogs: SeoAuditEntry[];
  upsertPageOverride: (
    path: string,
    patch: Partial<Omit<SeoPageOverride, 'path' | 'updatedAt' | 'updatedBy'>>,
    actor: string
  ) => void;
  removePageOverride: (path: string, actor: string) => void;
  updateSocialProfiles: (profiles: SeoSocialProfiles, actor: string) => void;
  updateVerification: (config: SeoVerificationConfig, actor: string) => void;
  updateAuthor: (name: string, bio: string, actor: string) => void;
  recordLlmsRefresh: (actor: string) => void;
}

function makeAudit(actor: string, action: string, target: string, summary: string): SeoAuditEntry {
  return {
    id: `seo-audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    actor: sanitizeSeoText(actor || 'Super Admin', 80),
    action,
    target: sanitizeSeoText(target, 120),
    summary: sanitizeSeoText(summary, 240),
  };
}

export const useSeoStore = create<SeoStoreState>()(
  persist(
    (set) => ({
      overrides: {},
      socialProfiles: {
        instagram: BRAND.links.instagram,
      },
      verification: {},
      authorName: BRAND.founderName,
      authorBio:
        'Founder of Suraj Automation and creator of SupplySarthi, experienced in corporate catering operations, B2B supply workflows, and data analytics.',
      lastLlmsRefreshAt: new Date().toISOString(),
      auditLogs: [
        {
          id: 'seo-audit-init',
          timestamp: new Date().toISOString(),
          actor: 'System',
          action: 'INIT',
          target: 'public-seo-config',
          summary: 'Initialized centralized SEO & GEO configuration synchronized with platform plans.',
        },
      ],

      upsertPageOverride: (path, patch, actor) => {
        if (isProtectedRoute(path)) return;
        const cleanPath = path.startsWith('/') ? path : `/${path}`;
        const now = new Date().toISOString();
        set((state) => {
          const prev = state.overrides[cleanPath];
          const next: SeoPageOverride = {
            path: cleanPath,
            title: patch.title !== undefined ? sanitizeSeoText(patch.title, 120) : prev?.title,
            description:
              patch.description !== undefined
                ? sanitizeSeoText(patch.description, 220)
                : prev?.description,
            ogTitle:
              patch.ogTitle !== undefined ? sanitizeSeoText(patch.ogTitle, 120) : prev?.ogTitle,
            ogDescription:
              patch.ogDescription !== undefined
                ? sanitizeSeoText(patch.ogDescription, 220)
                : prev?.ogDescription,
            ogImage:
              patch.ogImage !== undefined ? sanitizeSafeUrl(patch.ogImage) : prev?.ogImage,
            noindex: patch.noindex !== undefined ? Boolean(patch.noindex) : prev?.noindex,
            updatedAt: now,
            updatedBy: sanitizeSeoText(actor || 'Super Admin', 80),
          };
          return {
            overrides: { ...state.overrides, [cleanPath]: next },
            auditLogs: [
              makeAudit(
                actor,
                'UPDATE_PAGE_SEO',
                cleanPath,
                `Updated SEO metadata (noindex=${String(Boolean(next.noindex))})`
              ),
              ...state.auditLogs,
            ].slice(0, 100),
          };
        });
      },

      removePageOverride: (path, actor) => {
        set((state) => {
          const next = { ...state.overrides };
          delete next[path];
          return {
            overrides: next,
            auditLogs: [
              makeAudit(actor, 'RESET_PAGE_SEO', path, 'Reset SEO metadata override to default'),
              ...state.auditLogs,
            ].slice(0, 100),
          };
        });
      },

      updateSocialProfiles: (profiles, actor) => {
        const clean: SeoSocialProfiles = {
          linkedin: profiles.linkedin ? sanitizeSafeUrl(profiles.linkedin) : '',
          youtube: profiles.youtube ? sanitizeSafeUrl(profiles.youtube) : '',
          instagram: profiles.instagram ? sanitizeSafeUrl(profiles.instagram) : '',
          x: profiles.x ? sanitizeSafeUrl(profiles.x) : '',
          facebook: profiles.facebook ? sanitizeSafeUrl(profiles.facebook) : '',
        };
        set((state) => ({
          socialProfiles: clean,
          auditLogs: [
            makeAudit(actor, 'UPDATE_SOCIAL_PROFILES', 'sameAs', 'Updated verified official social profiles'),
            ...state.auditLogs,
          ].slice(0, 100),
        }));
      },

      updateVerification: (config, actor) => {
        const clean: SeoVerificationConfig = {
          gscVerificationMeta: config.gscVerificationMeta
            ? sanitizeSeoText(config.gscVerificationMeta, 120)
            : '',
          bingVerificationMeta: config.bingVerificationMeta
            ? sanitizeSeoText(config.bingVerificationMeta, 120)
            : '',
          ga4MeasurementId: config.ga4MeasurementId
            ? sanitizeSeoText(config.ga4MeasurementId, 40).replace(/[^A-Z0-9-]/gi, '')
            : '',
          indexNowKey: config.indexNowKey
            ? sanitizeSeoText(config.indexNowKey, 80).replace(/[^a-z0-9-]/gi, '')
            : '',
        };
        set((state) => ({
          verification: clean,
          auditLogs: [
            makeAudit(
              actor,
              'UPDATE_VERIFICATION',
              'search-console-analytics',
              'Updated public verification & analytics IDs'
            ),
            ...state.auditLogs,
          ].slice(0, 100),
        }));
      },

      updateAuthor: (name, bio, actor) => {
        set((state) => ({
          authorName: sanitizeSeoText(name || BRAND.founderName, 80),
          authorBio: sanitizeSeoText(bio, 400),
          auditLogs: [
            makeAudit(actor, 'UPDATE_AUTHOR', 'author-profile', 'Updated default article author profile'),
            ...state.auditLogs,
          ].slice(0, 100),
        }));
      },

      recordLlmsRefresh: (actor) => {
        const now = new Date().toISOString();
        set((state) => ({
          lastLlmsRefreshAt: now,
          auditLogs: [
            makeAudit(actor, 'REFRESH_LLMS_TXT', '/llms.txt', 'Refreshed llms.txt preview from live plan configuration'),
            ...state.auditLogs,
          ].slice(0, 100),
        }));
      },
    }),
    {
      name: 'ss_seo_admin_config_v1',
    }
  )
);

export function getVerifiedSameAsList(profiles: SeoSocialProfiles): string[] {
  return [profiles.linkedin, profiles.youtube, profiles.instagram, profiles.x, profiles.facebook].filter(
    (u): u is string => Boolean(u && /^https?:\/\//i.test(u))
  );
}
