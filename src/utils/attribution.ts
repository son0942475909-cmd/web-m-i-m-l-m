import type { LeadSource } from '../types/realEstate';

export interface LeadAttribution {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  refCode: string;
  referrerHost: string;
  clickIdType: 'fbclid' | 'gclid' | 'zalo' | '';
  landingPath: string;
  capturedAt: string;
}

export const ATTRIBUTION_STORAGE_KEY = 'vml_attribution_v1';

function sanitizeToken(raw: string | null | undefined, maxLen = 40): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^a-zA-Z0-9._\-\s/]/g, '')
    .slice(0, maxLen);
}

function extractExternalReferrerHost(referrer: string, currentHost: string): string {
  const trimmed = (referrer || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const own = (currentHost || '').toLowerCase().replace(/^www\./, '');
    if (!host || (own && host === own)) return '';
    return host.slice(0, 60);
  } catch {
    return '';
  }
}

/**
 * Pure parser for URL search params + referrer -> structured LeadAttribution.
 * Returns null if no campaign or external referrer signal is present.
 */
export function parseAttributionFromContext(input: {
  search: string;
  referrer: string;
  currentHost: string;
  pathname?: string;
  nowIso?: string;
}): LeadAttribution | null {
  const params = new URLSearchParams(input.search || '');
  const utmSource = sanitizeToken(params.get('utm_source'));
  const utmMedium = sanitizeToken(params.get('utm_medium'));
  const utmCampaign = sanitizeToken(params.get('utm_campaign'));
  const refCode = sanitizeToken(params.get('ref') || params.get('partner'));
  const clickIdType: LeadAttribution['clickIdType'] = params.has('fbclid')
    ? 'fbclid'
    : params.has('gclid')
      ? 'gclid'
      : params.has('zarsrc') || params.has('zalo')
        ? 'zalo'
        : '';
  const referrerHost = extractExternalReferrerHost(input.referrer, input.currentHost);

  if (!utmSource && !utmMedium && !utmCampaign && !refCode && !clickIdType && !referrerHost) {
    return null;
  }

  return {
    utmSource,
    utmMedium,
    utmCampaign,
    refCode,
    referrerHost,
    clickIdType,
    landingPath: (input.pathname || '/').slice(0, 80),
    capturedAt: input.nowIso ?? new Date().toISOString(),
  };
}

/**
 * Maps captured attribution to the exact LeadSource enum enforced by firestore.rules
 * and server/leadsBackup.ts.
 */
export function resolveLeadSourceFromAttribution(
  attribution: LeadAttribution | null,
  fallback: LeadSource = 'Web dự án',
): LeadSource {
  if (!attribution) return fallback;

  const src = attribution.utmSource.toLowerCase();
  const med = attribution.utmMedium.toLowerCase();
  const refHost = attribution.referrerHost.toLowerCase();

  if (
    src.includes('facebook') ||
    src === 'fb' ||
    src.includes('instagram') ||
    src === 'ig' ||
    attribution.clickIdType === 'fbclid' ||
    refHost.includes('facebook.com') ||
    refHost.includes('fb.com') ||
    refHost.includes('instagram.com')
  ) {
    return 'Facebook';
  }

  if (
    src.includes('zalo') ||
    attribution.clickIdType === 'zalo' ||
    refHost.includes('zalo.me') ||
    refHost.includes('zalo.vn')
  ) {
    return 'Zalo';
  }

  if (
    src.includes('partner') ||
    src.includes('doi-tac') ||
    src.includes('agency') ||
    attribution.refCode.toUpperCase().startsWith('DT')
  ) {
    return 'Đối tác';
  }

  if (
    src.includes('event') ||
    src.includes('su-kien') ||
    med.includes('event') ||
    med.includes('offline')
  ) {
    return 'Sự kiện';
  }

  if (src.includes('referral') || src.includes('gioi-thieu') || attribution.refCode.length > 0) {
    return 'Giới thiệu';
  }

  return fallback;
}

/**
 * Builds a concise campaign/referrer suffix to attach to lead `interest`
 * while strictly staying within Firestore's 160-character limit.
 */
export function buildInterestWithAttribution(
  interest: string,
  attribution: LeadAttribution | null,
  maxLength = 160,
): string {
  const cleanInterest = interest.trim();
  if (!attribution) return cleanInterest.slice(0, maxLength);

  const parts: string[] = [];
  if (attribution.utmSource) {
    parts.push(
      attribution.utmMedium
        ? `${attribution.utmSource}/${attribution.utmMedium}`
        : attribution.utmSource,
    );
  }
  if (attribution.utmCampaign) {
    parts.push(attribution.utmCampaign);
  }
  if (attribution.refCode) {
    parts.push(`ref:${attribution.refCode}`);
  } else if (parts.length === 0 && attribution.referrerHost) {
    parts.push(`nguồn:${attribution.referrerHost}`);
  } else if (parts.length === 0 && attribution.clickIdType) {
    parts.push(attribution.clickIdType);
  }

  if (parts.length === 0) return cleanInterest.slice(0, maxLength);

  const tag = ` [${parts.join(' · ')}]`;
  if (cleanInterest.length + tag.length <= maxLength) {
    return `${cleanInterest}${tag}`;
  }

  // Keep full interest priority; only append tag if enough room remains for >= 24 chars of interest
  const allowedInterestLen = maxLength - tag.length;
  if (allowedInterestLen >= 24) {
    return `${cleanInterest.slice(0, allowedInterestLen - 1).trimEnd()}…${tag}`;
  }
  return cleanInterest.slice(0, maxLength);
}

/**
 * Captures first-touch attribution in sessionStorage.
 * If the current URL carries explicit UTM/ref params, they override an earlier referrer-only entry.
 */
export function captureSessionAttribution(): LeadAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const existing = readSessionAttribution();
    const fresh = parseAttributionFromContext({
      search: window.location.search,
      referrer: document.referrer,
      currentHost: window.location.hostname,
      pathname: window.location.pathname,
    });

    if (!fresh) return existing;

    const freshHasExplicitCampaign = Boolean(
      fresh.utmSource || fresh.utmCampaign || fresh.refCode || fresh.clickIdType,
    );
    if (!existing || freshHasExplicitCampaign) {
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return existing;
  } catch {
    return null;
  }
}

export function readSessionAttribution(): LeadAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LeadAttribution>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      utmSource: sanitizeToken(parsed.utmSource),
      utmMedium: sanitizeToken(parsed.utmMedium),
      utmCampaign: sanitizeToken(parsed.utmCampaign),
      refCode: sanitizeToken(parsed.refCode),
      referrerHost: sanitizeToken(parsed.referrerHost, 60),
      clickIdType:
        parsed.clickIdType === 'fbclid' ||
        parsed.clickIdType === 'gclid' ||
        parsed.clickIdType === 'zalo'
          ? parsed.clickIdType
          : '',
      landingPath: sanitizeToken(parsed.landingPath, 80) || '/',
      capturedAt: typeof parsed.capturedAt === 'string' ? parsed.capturedAt : '',
    };
  } catch {
    return null;
  }
}
