import {
  DEFAULT_SITE_CONFIG,
  SEED_ACCOUNTS,
  SEED_APPOINTMENTS,
  SEED_CHAT_MESSAGES,
  SEED_CUSTOMER_FAVORITES,
  SEED_DEALS,
  SEED_LEADS,
  SEED_LISTINGS,
  SEED_NEWS,
  SEED_NOTIFICATIONS,
  SEED_PARTNER_REFERRALS,
  SEED_TASKS,
  SEED_UNITS,
} from '../data/projectData';
import type {
  Appointment,
  ChatMessage,
  CustomerFavorite,
  Deal,
  Lead,
  NewsArticle,
  PartnerReferral,
  PropertyListing,
  SiteConfig,
  SiteSectionKey,
  StaffNotification,
  StaffTask,
  Unit,
  UserAccountProfile,
  WorkspaceThemeMode,
} from '../types/realEstate';
import { isDemoModeEnabled } from '../utils/clientSecurity';

export const LEGACY_PII_STORAGE_KEY = 'spring_town_state_v2';
export const PREFS_STORAGE_KEY = 'vml_public_prefs_v1';
export const DEMO_STORAGE_KEY = 'vml_demo_sandbox_v1';

export interface PersistedPublicPrefs {
  siteConfig: SiteConfig;
  workspaceTheme: WorkspaceThemeMode;
}

export interface PersistedLocalState {
  units: Unit[];
  leads: Lead[];
  appointments: Appointment[];
  deals: Deal[];
  news: NewsArticle[];
  siteConfig: SiteConfig;
  accounts: UserAccountProfile[];
  customerFavorites: CustomerFavorite[];
  partnerReferrals: PartnerReferral[];
  tasks: StaffTask[];
  chatMessages: ChatMessage[];
  listings: PropertyListing[];
  notifications: StaffNotification[];
  workspaceTheme: WorkspaceThemeMode;
}

export function mergeSectionOrder(existing?: SiteSectionKey[]): SiteSectionKey[] {
  if (!Array.isArray(existing) || existing.length === 0) {
    return [...DEFAULT_SITE_CONFIG.sectionOrder];
  }
  const result = [...existing];
  for (const key of DEFAULT_SITE_CONFIG.sectionOrder) {
    if (!result.includes(key)) {
      if (key === 'amenities') {
        const idx = result.indexOf('subdivisions');
        if (idx >= 0) result.splice(idx + 1, 0, key);
        else result.push(key);
      } else if (key === 'legal') {
        const idx = result.indexOf('amenities');
        if (idx >= 0) result.splice(idx + 1, 0, key);
        else result.push(key);
      } else if (key === 'faq') {
        const idx = result.indexOf('gallery');
        if (idx >= 0) result.splice(idx + 1, 0, key);
        else result.push(key);
      } else {
        result.push(key);
      }
    }
  }
  return result;
}

export function normalizeSiteHotline(rawHotline?: string): string {
  const trimmed = rawHotline?.trim() ?? '';
  const digits = trimmed.replace(/\D/g, '');
  if (!trimmed || trimmed === 'Đang cập nhật' || digits === '0355279669') {
    return DEFAULT_SITE_CONFIG.hotline;
  }
  return trimmed;
}

export function sanitizeLoadedSiteConfig(rawConfig?: Partial<SiteConfig>): SiteConfig {
  if (!rawConfig) return DEFAULT_SITE_CONFIG;
  return {
    ...DEFAULT_SITE_CONFIG,
    ...rawConfig,
    sectionOrder: mergeSectionOrder(rawConfig.sectionOrder),
    hotline: normalizeSiteHotline(rawConfig.hotline),
    seoTitle:
      !rawConfig.seoTitle || rawConfig.seoTitle.includes('Spring Town')
        ? DEFAULT_SITE_CONFIG.seoTitle
        : rawConfig.seoTitle,
    domain:
      !rawConfig.domain || rawConfig.domain.includes('springtown')
        ? DEFAULT_SITE_CONFIG.domain
        : rawConfig.domain,
  };
}

export function getDefaultLocalState(includeDemoPii = isDemoModeEnabled()): PersistedLocalState {
  if (!includeDemoPii) {
    return {
      units: SEED_UNITS,
      leads: [],
      appointments: [],
      deals: [],
      news: SEED_NEWS,
      siteConfig: DEFAULT_SITE_CONFIG,
      accounts: [],
      customerFavorites: [],
      partnerReferrals: [],
      tasks: [],
      chatMessages: [],
      listings: [],
      notifications: [],
      workspaceTheme: 'light',
    };
  }
  return {
    units: SEED_UNITS,
    leads: SEED_LEADS,
    appointments: SEED_APPOINTMENTS,
    deals: SEED_DEALS,
    news: SEED_NEWS,
    siteConfig: DEFAULT_SITE_CONFIG,
    accounts: SEED_ACCOUNTS,
    customerFavorites: SEED_CUSTOMER_FAVORITES,
    partnerReferrals: SEED_PARTNER_REFERRALS,
    tasks: SEED_TASKS,
    chatMessages: SEED_CHAT_MESSAGES,
    listings: SEED_LISTINGS,
    notifications: SEED_NOTIFICATIONS,
    workspaceTheme: 'light',
  };
}

export function loadLocalState(): PersistedLocalState {
  const demoAllowed = isDemoModeEnabled();
  const defaults = getDefaultLocalState(demoAllowed);
  try {
    // Always purge legacy key that previously mixed Cloud PII into browser localStorage
    window.localStorage.removeItem(LEGACY_PII_STORAGE_KEY);

    let siteConfig = defaults.siteConfig;
    let workspaceTheme = defaults.workspaceTheme;
    const rawPrefs = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (rawPrefs) {
      const parsedPrefs = JSON.parse(rawPrefs) as Partial<PersistedPublicPrefs>;
      if (parsedPrefs.siteConfig) {
        siteConfig = sanitizeLoadedSiteConfig(parsedPrefs.siteConfig);
      }
      if (parsedPrefs.workspaceTheme) {
        workspaceTheme = parsedPrefs.workspaceTheme;
      }
    }

    if (!demoAllowed) {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
      return {
        ...defaults,
        siteConfig,
        workspaceTheme,
      };
    }

    const rawDemo = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!rawDemo) {
      return {
        ...defaults,
        siteConfig,
        workspaceTheme,
      };
    }
    const parsed = JSON.parse(rawDemo) as Partial<PersistedLocalState>;
    return {
      units: Array.isArray(parsed.units) && parsed.units.length > 0 ? parsed.units : defaults.units,
      leads: Array.isArray(parsed.leads) && parsed.leads.length > 0 ? parsed.leads : defaults.leads,
      appointments:
        Array.isArray(parsed.appointments) && parsed.appointments.length > 0
          ? parsed.appointments
          : defaults.appointments,
      deals: Array.isArray(parsed.deals) && parsed.deals.length > 0 ? parsed.deals : defaults.deals,
      news: Array.isArray(parsed.news) && parsed.news.length > 0 ? parsed.news : defaults.news,
      siteConfig: parsed.siteConfig ? sanitizeLoadedSiteConfig(parsed.siteConfig) : siteConfig,
      accounts:
        Array.isArray(parsed.accounts) && parsed.accounts.length > 0
          ? parsed.accounts
          : defaults.accounts,
      customerFavorites: Array.isArray(parsed.customerFavorites)
        ? parsed.customerFavorites
        : defaults.customerFavorites,
      partnerReferrals:
        Array.isArray(parsed.partnerReferrals) && parsed.partnerReferrals.length > 0
          ? parsed.partnerReferrals
          : defaults.partnerReferrals,
      tasks: Array.isArray(parsed.tasks) && parsed.tasks.length > 0 ? parsed.tasks : defaults.tasks,
      chatMessages:
        Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0
          ? parsed.chatMessages
          : defaults.chatMessages,
      listings:
        Array.isArray(parsed.listings) && parsed.listings.length > 0
          ? parsed.listings.map((item) => ({
              ...item,
              description: typeof item.description === 'string' ? item.description : '',
              authorUid:
                typeof item.authorUid === 'string' && item.authorUid.length > 0
                  ? item.authorUid
                  : item.isMine
                    ? 'admin-demo'
                    : 'partner-demo-1',
              authorRole:
                item.authorRole === 'admin' || item.authorRole === 'partner'
                  ? item.authorRole
                  : item.isMine
                    ? 'admin'
                    : 'partner',
              agencyName:
                typeof item.agencyName === 'string'
                  ? item.agencyName
                  : item.isMine
                    ? 'Vinhomes Mỹ Lâm · Phòng kinh doanh'
                    : 'Đại lý F1 mẫu',
              approvalStatus:
                item.approvalStatus === 'Chờ duyệt' ||
                item.approvalStatus === 'Đã duyệt' ||
                item.approvalStatus === 'Từ chối'
                  ? item.approvalStatus
                  : 'Đã duyệt',
            }))
          : defaults.listings,
      notifications:
        Array.isArray(parsed.notifications) && parsed.notifications.length > 0
          ? parsed.notifications
          : defaults.notifications,
      workspaceTheme: parsed.workspaceTheme ?? workspaceTheme,
    };
  } catch {
    return defaults;
  }
}
