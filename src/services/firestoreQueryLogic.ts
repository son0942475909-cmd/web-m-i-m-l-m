import type {
  AdminTab,
  AppView,
  PartnerReferralStatus,
  SiteConfig,
  SiteSectionKey,
} from '../types/realEstate';

export const FIRESTORE_PAGE_SIZE = 25;
export const PUBLIC_NEWS_PAGE_SIZE = 12;
export const LEAD_NOTES_PAGE_SIZE = 30;

export const PARTNER_REFERRAL_STATUS_OPTIONS: PartnerReferralStatus[] = [
  'Mới gửi',
  'Đã xác nhận',
  'Đang chăm sóc',
  'Đã đặt cọc',
  'Đã chốt',
];

export interface PaginatedSlice<T> {
  items: T[];
  hasMore: boolean;
  lastItem: T | null;
}

/**
 * Slices a `limit(pageSize + 1)` Firestore result into the current page,
 * a deterministic `hasMore` flag, and the cursor snapshot for `startAfter`.
 */
export function slicePageDocs<T>(docs: readonly T[], pageSize = FIRESTORE_PAGE_SIZE): PaginatedSlice<T> {
  const safePageSize = Math.max(1, pageSize);
  const hasMore = docs.length > safePageSize;
  const items = hasMore ? docs.slice(0, safePageSize) : [...docs];
  return {
    items,
    hasMore,
    lastItem: items.length > 0 ? items[items.length - 1] : null,
  };
}

/**
 * Merges two item lists while preserving order and removing duplicate keys.
 * Earlier entries (e.g., fresh live page 1) take precedence over older paginated entries.
 */
export function mergeByKey<T>(
  primary: readonly T[],
  secondary: readonly T[],
  getKey: (item: T) => string,
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of primary) {
    const key = getKey(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  for (const item of secondary) {
    const key = getKey(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

/**
 * Avoid reading `units` on the public homepage when the `products` section is hidden.
 */
export function shouldFetchPublicUnits(
  hiddenSections: readonly SiteSectionKey[],
  view: AppView,
): boolean {
  if (view === 'customer' || view === 'partner' || view === 'admin') {
    return true;
  }
  return !hiddenSections.includes('products');
}

/**
 * Avoid reading `news` on the public homepage when the `news` section is hidden.
 */
export function shouldFetchPublicNews(
  hiddenSections: readonly SiteSectionKey[],
  view: AppView,
): boolean {
  if (view === 'admin') {
    return true;
  }
  return !hiddenSections.includes('news');
}

export type AdminLazyCollection =
  | 'appointments'
  | 'deals'
  | 'users'
  | 'partnerReferrals'
  | 'listings'
  | 'news';

/**
 * Returns only the secondary Firestore collections actually needed by the active Admin tab.
 */
export function getRequiredCollectionsForAdminTab(tab: AdminTab): AdminLazyCollection[] {
  switch (tab) {
    case 'dashboard':
      return ['appointments', 'deals', 'partnerReferrals'];
    case 'business':
      return ['deals', 'appointments'];
    case 'appointments':
      return ['appointments'];
    case 'deals':
      return ['deals'];
    case 'staff':
      return ['users', 'partnerReferrals'];
    case 'listings':
      return ['listings'];
    case 'news':
    case 'content':
      return ['news'];
    default:
      return [];
  }
}

/**
 * Returns true only if at least one patched field actually differs from the current record.
 */
export function hasRecordChanges<T extends object>(
  current: T | undefined,
  patch: Partial<T>,
): boolean {
  if (!current) return true;
  const keys = Object.keys(patch) as (keyof T)[];
  for (const key of keys) {
    if (patch[key] !== undefined && current[key] !== patch[key]) {
      return true;
    }
  }
  return false;
}

/**
 * Shallow equality check for SiteConfig to skip no-op writes to `siteConfig/main`.
 */
export function isSiteConfigEqual(a: SiteConfig, b: SiteConfig): boolean {
  if (
    a.domain !== b.domain ||
    a.seoTitle !== b.seoTitle ||
    a.hotline !== b.hotline ||
    a.defaultAssignee !== b.defaultAssignee ||
    a.accentTheme !== b.accentTheme
  ) {
    return false;
  }
  if (a.sectionOrder.length !== b.sectionOrder.length) return false;
  if (a.hiddenSections.length !== b.hiddenSections.length) return false;
  for (let i = 0; i < a.sectionOrder.length; i += 1) {
    if (a.sectionOrder[i] !== b.sectionOrder[i]) return false;
  }
  for (let i = 0; i < a.hiddenSections.length; i += 1) {
    if (a.hiddenSections[i] !== b.hiddenSections[i]) return false;
  }
  return true;
}

/**
 * Detects Firestore missing composite index errors so filtered+ordered queries
 * can degrade gracefully before `firestore.indexes.json` is deployed.
 */
export function isMissingIndexError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
  const message =
    'message' in error ? String((error as { message?: unknown }).message ?? '').toLowerCase() : '';
  return (
    code === 'failed-precondition' ||
    message.includes('requires an index') ||
    message.includes('failed-precondition')
  );
}
