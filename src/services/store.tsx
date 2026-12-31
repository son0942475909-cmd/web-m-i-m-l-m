import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  browserPopupRedirectResolver,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from '@firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  googleProvider,
  handleFirestoreError,
  logFirestoreError,
} from '../firebase';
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
  SEED_STAFF,
  SEED_TASKS,
  SEED_UNITS,
} from '../data/projectData';
import type {
  AdminTab,
  AppView,
  Appointment,
  AppointmentStatus,
  ChatMessage,
  CustomerFavorite,
  CustomerTab,
  Deal,
  DealStage,
  Lead,
  LeadNote,
  LeadStatus,
  ListingApprovalStatus,
  ListingCategory,
  NewsArticle,
  PartnerReferral,
  PartnerReferralStatus,
  PartnerTab,
  PropertyListing,
  SiteConfig,
  StaffMember,
  StaffNotification,
  StaffTask,
  SubdivisionId,
  TaskStatus,
  Unit,
  UnitStatus,
  UnitType,
  UserAccountProfile,
  UserRole,
  WorkspaceThemeMode,
} from '../types/realEstate';
import {
  canEditListing,
  canModerateListing,
  resolveListingApprovalOnSave,
  resolvePortalViewForRole,
  sanitizeDocId,
} from '../utils/realEstateLogic';
import {
  getIdleLogoutMinutes,
  getIdleLogoutMs,
  isDemoModeEnabled,
} from '../utils/clientSecurity';
import type { SiteSectionKey } from '../types/realEstate';
import { buildPathForRoute, resolveRouteFromLocation } from './routing';
import {
  buildInterestWithAttribution,
  readSessionAttribution,
  resolveLeadSourceFromAttribution,
} from '../utils/attribution';

import {
  DEMO_STORAGE_KEY,
  LEGACY_PII_STORAGE_KEY,
  PREFS_STORAGE_KEY,
  getDefaultLocalState,
  loadLocalState,
  mergeSectionOrder,
  type PersistedLocalState,
  type PersistedPublicPrefs,
} from './localPersistence';
import { waitForLeadReceipt } from './leadReceipt';
import {
  FIRESTORE_PAGE_SIZE,
  LEAD_NOTES_PAGE_SIZE,
  PUBLIC_NEWS_PAGE_SIZE,
  getRequiredCollectionsForAdminTab,
  hasRecordChanges,
  isMissingIndexError,
  isSiteConfigEqual,
  mergeByKey,
  shouldFetchPublicNews,
  shouldFetchPublicUnits,
  slicePageDocs,
  type AdminLazyCollection,
} from './firestoreQueryLogic';
import { asProjectVideo, projectVideos, type ProjectVideo } from './videoLibrary';
import { readDemoVideos, type VideoPost } from './videoPosts';

const loadWorkspaceDb = () => import('./workspaceDb');
type WorkspaceDb = typeof import('./workspaceDb');
type FirestoreCursor = import('./workspaceDb').QueryDocumentSnapshot<import('./workspaceDb').DocumentData>;

export type PaginationCollectionKey =
  | 'leads'
  | 'units'
  | 'appointments'
  | 'deals'
  | 'accounts'
  | 'partnerReferrals'
  | 'listings';

export interface CollectionPaginationState {
  hasMore: boolean;
  loading: boolean;
}

type PaginationStateMap = Record<PaginationCollectionKey, CollectionPaginationState>;

const INITIAL_PAGINATION_STATE: PaginationStateMap = {
  leads: { hasMore: false, loading: false },
  units: { hasMore: false, loading: false },
  appointments: { hasMore: false, loading: false },
  deals: { hasMore: false, loading: false },
  accounts: { hasMore: false, loading: false },
  partnerReferrals: { hasMore: false, loading: false },
  listings: { hasMore: false, loading: false },
};

export interface ListingMutationPayload {
  category: ListingCategory;
  projectName: string;
  subdivision: SubdivisionId;
  unitCode: string;
  title: string;
  description: string;
  priceLabel: string;
  areaLabel: string;
  bedrooms: number;
  imageSrc?: string;
}

interface SpringTownContextValue {
  view: AppView;
  adminTab: AdminTab;
  customerTab: CustomerTab;
  partnerTab: PartnerTab;
  navigate: (view: AppView, tab?: AdminTab) => void;
  setAdminTab: (tab: AdminTab) => void;
  setCustomerTab: (tab: CustomerTab) => void;
  setPartnerTab: (tab: PartnerTab) => void;
  user: User | null;
  authReady: boolean;
  currentProfile: UserAccountProfile | null;
  activeRole: UserRole | null;
  isCloudAdmin: boolean;
  isDemoAdmin: boolean;
  demoModeEnabled: boolean;
  authError: string | null;
  authNotice: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleForRole: (preferredRole: UserRole, agencyName?: string) => Promise<void>;
  enterDemoRole: (role: UserRole) => void;
  enterDemoAdmin: () => void;
  logout: () => Promise<void>;
  logoutAdmin: () => Promise<void>;
  units: Unit[];
  leads: Lead[];
  appointments: Appointment[];
  deals: Deal[];
  news: NewsArticle[];
  staff: StaffMember[];
  accounts: UserAccountProfile[];
  customerFavorites: CustomerFavorite[];
  partnerReferrals: PartnerReferral[];
  siteConfig: SiteConfig;
  selectedInterestPrefill: string;
  setSelectedInterestPrefill: (val: string) => void;
  submitPublicLead: (payload: {
    fullName: string;
    phone: string;
    interest: string;
  }) => Promise<Lead>;
  toggleFavoriteUnit: (unit: Unit, note?: string) => Promise<void>;
  bookCustomerVisit: (payload: {
    time: string;
    subdivision: SubdivisionId | 'Tất cả';
    detail: string;
  }) => Promise<Appointment>;
  submitPartnerReferral: (payload: {
    customerName: string;
    customerPhone: string;
    unitCode: string;
    interest: string;
  }) => Promise<PartnerReferral>;
  updatePartnerReferralStatus: (id: string, status: PartnerReferralStatus) => Promise<void>;
  approvePartnerAccount: (uid: string) => Promise<void>;
  updateAccountRole: (uid: string, role: UserRole) => Promise<void>;
  updateUnitStatus: (unitId: string, status: UnitStatus) => Promise<void>;
  updateUnitPrice: (unitId: string, price: string) => Promise<void>;
  addUnit: (payload: {
    code: string;
    type: UnitType;
    lotSpec: string;
    subdivision: SubdivisionId;
    price: string;
    status: UnitStatus;
    viewType: string;
  }) => Promise<void>;
  updateLead: (
    leadId: string,
    patch: Partial<Pick<Lead, 'status' | 'assignee' | 'nextFollowUp' | 'interest'>>,
  ) => Promise<void>;
  addLeadNote: (leadId: string, content: string) => Promise<void>;
  addAppointment: (payload: Omit<Appointment, 'id'>) => Promise<void>;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => Promise<void>;
  addDeal: (payload: Omit<Deal, 'id' | 'updatedLabel'>) => Promise<void>;
  updateDealStage: (id: string, stage: DealStage) => Promise<void>;
  updateSiteConfig: (next: SiteConfig) => Promise<void>;
  toggleNewsPublished: (id: string) => Promise<void>;
  addNewsArticle: (payload: Omit<NewsArticle, 'id'>) => Promise<void>;
  updateNewsArticle: (
    id: string,
    patch: Partial<Pick<NewsArticle, 'title' | 'summary' | 'category' | 'published'>>,
  ) => Promise<void>;
  seedDemoToCloud: () => Promise<string>;
  tasks: StaffTask[];
  addTask: (payload: Omit<StaffTask, 'id'>) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  chatMessages: ChatMessage[];
  sendChatMessage: (peerId: string, content: string) => void;
  listings: PropertyListing[];
  addListing: (payload: ListingMutationPayload) => Promise<PropertyListing>;
  updateListing: (id: string, payload: ListingMutationPayload) => Promise<void>;
  moderateListing: (
    id: string,
    decision: 'Đã duyệt' | 'Từ chối',
    reviewNote?: string,
  ) => Promise<void>;
  deleteListing: (id: string) => Promise<void>;
  notifications: StaffNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  workspaceTheme: WorkspaceThemeMode;
  setWorkspaceTheme: (mode: WorkspaceThemeMode) => void;
  pagination: PaginationStateMap;
  loadMoreCollection: (collectionKey: PaginationCollectionKey) => Promise<void>;
  loadLeadNotes: (leadId: string) => Promise<void>;
  loadingLeadNotesId: string | null;
}

const SpringTownContext = createContext<SpringTownContextValue | null>(null);

// Public pages do not need to render again for auth readiness, CRM or workspace-only updates.
type PublicSiteValue = Pick<SpringTownContextValue,
  'siteConfig' | 'news' | 'units' | 'activeRole' | 'navigate' | 'selectedInterestPrefill' |
  'setSelectedInterestPrefill' | 'submitPublicLead'
> & { videos: ProjectVideo[] };
const PublicSiteContext = createContext<PublicSiteValue | null>(null);

function resolveInitialRoute(): { view: AppView; tab: AdminTab; partnerTab: PartnerTab } {
  return resolveRouteFromLocation(window.location.pathname, window.location.hash);
}

function getDemoProfileForRole(role: UserRole): UserAccountProfile {
  const found = SEED_ACCOUNTS.find((a) => a.role === role && a.status === 'active');
  if (found) return { ...found, isDemo: true };
  return {
    uid: `${role}-demo`,
    email: `${role}@example.com`,
    displayName:
      role === 'admin'
        ? 'Quản lý dự án'
        : role === 'partner'
          ? 'Đối tác mẫu 1'
          : 'Khách hàng mẫu 1',
    phone: '0900 000 678',
    role,
    requestedRole: 'none',
    agencyName: role === 'partner' ? 'Đại lý F1 mẫu' : '',
    partnerCode: role === 'partner' ? 'ML-F1-008' : '',
    status: 'active',
    isDemo: true,
  };
}

export function SpringTownProvider({ children }: { children: React.ReactNode }) {
  const initialLocal = useMemo(() => loadLocalState(), []);
  const initialRoute = useMemo(() => resolveInitialRoute(), []);

  const [view, setView] = useState<AppView>(initialRoute.view);
  const [adminTab, setAdminTabState] = useState<AdminTab>(initialRoute.tab);
  const [customerTab, setCustomerTab] = useState<CustomerTab>('overview');
  const [partnerTab, setPartnerTabState] = useState<PartnerTab>(initialRoute.partnerTab);

  const demoModeEnabled = useMemo(() => isDemoModeEnabled(), []);
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceDb | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [currentProfile, setCurrentProfile] = useState<UserAccountProfile | null>(() => {
    if (!demoModeEnabled) return null;
    if (initialRoute.view === 'admin') return getDemoProfileForRole('admin');
    if (initialRoute.view === 'customer') return getDemoProfileForRole('customer');
    if (initialRoute.view === 'partner') return getDemoProfileForRole('partner');
    return null;
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [units, setUnits] = useState<Unit[]>(initialLocal.units);
  const [leads, setLeads] = useState<Lead[]>(initialLocal.leads);
  const [appointments, setAppointments] = useState<Appointment[]>(initialLocal.appointments);
  const [deals, setDeals] = useState<Deal[]>(initialLocal.deals);
  const [news, setNews] = useState<NewsArticle[]>(initialLocal.news);
  const [publishedClips, setPublishedClips] = useState<VideoPost[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(initialLocal.siteConfig);
  const [accounts, setAccounts] = useState<UserAccountProfile[]>(initialLocal.accounts);
  const [customerFavorites, setCustomerFavorites] = useState<CustomerFavorite[]>(
    initialLocal.customerFavorites,
  );
  const [partnerReferrals, setPartnerReferrals] = useState<PartnerReferral[]>(
    initialLocal.partnerReferrals,
  );
  const [tasks, setTasks] = useState<StaffTask[]>(initialLocal.tasks);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(initialLocal.chatMessages);
  const [listings, setListings] = useState<PropertyListing[]>(initialLocal.listings);
  const [notifications, setNotifications] = useState<StaffNotification[]>(
    initialLocal.notifications,
  );
  const [workspaceTheme, setWorkspaceTheme] = useState<WorkspaceThemeMode>(
    initialLocal.workspaceTheme,
  );
  const [selectedInterestPrefill, setSelectedInterestPrefill] = useState<string>('');
  const [siteConfigLoaded, setSiteConfigLoaded] = useState(false);
  const [pagination, setPagination] = useState<PaginationStateMap>(INITIAL_PAGINATION_STATE);
  const [loadingLeadNotesId, setLoadingLeadNotesId] = useState<string | null>(null);

  const cursorsRef = useRef<Partial<Record<PaginationCollectionKey, FirestoreCursor | null>>>({});
  const orderedFallbackRef = useRef<Partial<Record<PaginationCollectionKey, boolean>>>({});
  const loadedLeadNoteIdsRef = useRef<Set<string>>(new Set());
  const adminLoadedCollectionsRef = useRef<Set<AdminLazyCollection>>(new Set());
  const publicUnitsLoadedRef = useRef(false);
  const publicNewsLoadedRef = useRef(false);

  const activeRole: UserRole | null = currentProfile?.role ?? (isCloudAdmin ? 'admin' : null);
  const isDemoAdmin = Boolean(currentProfile?.role === 'admin' && currentProfile.isDemo);

  // Persist non-PII public/theme preferences cleanly
  useEffect(() => {
    try {
      const prefs: PersistedPublicPrefs = {
        siteConfig,
        workspaceTheme,
      };
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [siteConfig, workspaceTheme]);

  // Persist demo sandbox state ONLY in dev demo mode when no real Cloud user is signed in (never persist real Cloud PII)
  useEffect(() => {
    if (!demoModeEnabled || user || (currentProfile && !currentProfile.isDemo)) {
      try {
        window.localStorage.removeItem(DEMO_STORAGE_KEY);
        window.localStorage.removeItem(LEGACY_PII_STORAGE_KEY);
      } catch {
        // ignore
      }
      return;
    }

    const timer = window.setTimeout(() => {
      try {
        const payload: PersistedLocalState = {
          units,
          leads,
          appointments,
          deals,
          news,
          siteConfig,
          accounts,
          customerFavorites,
          partnerReferrals,
          tasks,
          chatMessages,
          listings,
          notifications,
          workspaceTheme,
        };
        window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // ignore storage quota errors
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [
    demoModeEnabled,
    user,
    currentProfile,
    units,
    leads,
    appointments,
    deals,
    news,
    siteConfig,
    accounts,
    customerFavorites,
    partnerReferrals,
    tasks,
    chatMessages,
    listings,
    notifications,
    workspaceTheme,
  ]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', siteConfig.accentTheme);
  }, [siteConfig.accentTheme]);

  // Sync browser Back/Forward (popstate) and direct hash navigation (#du-an, #quan-tri, etc.)
  useEffect(() => {
    const syncFromLocation = () => {
      const next = resolveInitialRoute();
      setView(next.view);
      setAdminTabState(next.tab);
      setPartnerTabState(next.partnerTab);
      if (demoModeEnabled) {
        if (next.view === 'admin') {
          setCurrentProfile((prev) =>
            prev?.role === 'admin' ? prev : getDemoProfileForRole('admin'),
          );
        } else if (next.view === 'partner') {
          setCurrentProfile((prev) =>
            prev?.role === 'partner' ? prev : getDemoProfileForRole('partner'),
          );
        } else if (next.view === 'customer') {
          setCurrentProfile((prev) =>
            prev?.role === 'customer' ? prev : getDemoProfileForRole('customer'),
          );
        }
      }
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, [demoModeEnabled]);

  // Listen to Firebase Auth state and resolve user profile/role from Firestore
  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        let database: WorkspaceDb;
        try {
          database = await loadWorkspaceDb();
        } catch {
          if (!active || auth.currentUser !== nextUser) return;
          setWorkspace(null);
          setCurrentProfile(null);
          setIsCloudAdmin(false);
          setAuthError('Không tải được dữ liệu tài khoản. Vui lòng kiểm tra kết nối và tải lại trang.');
          setAuthReady(true);
          return;
        }
        if (!active || auth.currentUser !== nextUser) return;
        setWorkspace(database);
        void database.testFirestoreConnection();
        const { db, doc, getDoc } = database;
        let adminVerified = false;
        if (nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
          adminVerified = true;
        } else {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
            adminVerified = adminSnap.exists();
          } catch {
            adminVerified = false;
          }
        }
        if (!active || auth.currentUser !== nextUser) return;
        setIsCloudAdmin(adminVerified);

        try {
          const userSnap = await getDoc(doc(db, 'users', nextUser.uid));
          if (!active || auth.currentUser !== nextUser) return;
          if (userSnap.exists()) {
            const data = userSnap.data();
            const resolvedRole: UserRole = adminVerified
              ? 'admin'
              : data.role === 'partner' && data.status === 'active'
                ? 'partner'
                : 'customer';
            setCurrentProfile({
              uid: nextUser.uid,
              email: String(data.email ?? nextUser.email ?? ''),
              displayName: String(data.displayName ?? nextUser.displayName ?? 'Thành viên Vinhomes Mỹ Lâm'),
              phone: String(data.phone ?? ''),
              role: resolvedRole,
              requestedRole: data.requestedRole === 'partner' ? 'partner' : 'none',
              agencyName: String(data.agencyName ?? ''),
              partnerCode: String(data.partnerCode ?? ''),
              status: data.status === 'pending' ? 'pending' : 'active',
              isDemo: false,
            });
          } else if (adminVerified) {
            setCurrentProfile({
              uid: nextUser.uid,
              email: nextUser.email ?? BOOTSTRAPPED_ADMIN_EMAIL,
              displayName: nextUser.displayName || 'Quản trị viên',
              phone: '',
              role: 'admin',
              requestedRole: 'none',
              agencyName: 'Vinhomes Mỹ Lâm · Phòng kinh doanh',
              partnerCode: '',
              status: 'active',
              isDemo: false,
            });
          }
        } catch {
          if (!active || auth.currentUser !== nextUser) return;
          if (adminVerified) {
            setCurrentProfile({
              uid: nextUser.uid,
              email: nextUser.email ?? BOOTSTRAPPED_ADMIN_EMAIL,
              displayName: nextUser.displayName || 'Quản trị viên',
              phone: '',
              role: 'admin',
              requestedRole: 'none',
              agencyName: 'Vinhomes Mỹ Lâm · Phòng kinh doanh',
              partnerCode: '',
              status: 'active',
              isDemo: false,
            });
          }
        }
      } else {
        setWorkspace(null);
        setIsCloudAdmin(false);
        setCurrentProfile((prev) => (prev?.isDemo ? prev : null));
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // One-time read of public siteConfig/main (1 doc read) before deciding whether to fetch units/news
  useEffect(() => {
    let active = true;
    async function loadSiteConfig() {
      const { db, doc, getDoc } = await import('./publicDb');
      if (!active) return;
      try {
        const configSnap = await getDoc(doc(db, 'siteConfig', 'main'));
        if (active && configSnap.exists()) {
          const data = configSnap.data() as Partial<SiteConfig>;
          setSiteConfig((prev) => ({
            ...prev,
            domain: data.domain && !data.domain.includes('springtown') ? data.domain : prev.domain,
            seoTitle:
              data.seoTitle && !data.seoTitle.includes('Spring Town')
                ? data.seoTitle
                : prev.seoTitle,
            hotline:
              data.hotline &&
              data.hotline !== 'Đang cập nhật' &&
              data.hotline.replace(/\D/g, '') !== '0355279669'
                ? data.hotline
                : prev.hotline,
            defaultAssignee: data.defaultAssignee ?? prev.defaultAssignee,
            accentTheme: data.accentTheme ?? prev.accentTheme,
            sectionOrder: Array.isArray(data.sectionOrder)
              ? mergeSectionOrder(data.sectionOrder)
              : prev.sectionOrder,
            hiddenSections: Array.isArray(data.hiddenSections)
              ? data.hiddenSections
              : prev.hiddenSections,
          }));
        }
      } catch {
        // Keep local/default config if Firestore not seeded yet
      } finally {
        if (active) setSiteConfigLoaded(true);
      }
    }

    void loadSiteConfig().catch(() => {
      if (active) setSiteConfigLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Demand-gated public reads: skip units/news reads on `/` when those sections are hidden
  useEffect(() => {
    if (!siteConfigLoaded) return;
    const needUnits = !publicUnitsLoadedRef.current && shouldFetchPublicUnits(siteConfig.hiddenSections, view);
    const needNews = !publicNewsLoadedRef.current && shouldFetchPublicNews(siteConfig.hiddenSections, view);
    if (!needUnits && !needNews) return;

    let active = true;
    async function loadPublicCatalogs() {
      const { db, collection, documentId, getDocs, limit, orderBy, query, where } = await import('./publicDb');
      if (!active) return;

      const tasks: Promise<void>[] = [];

      if (needUnits) {
        publicUnitsLoadedRef.current = true;
        tasks.push(
          (async () => {
            try {
              let unitsSnap: Awaited<ReturnType<typeof getDocs>>;
              try {
                unitsSnap = await getDocs(
                  query(
                    collection(db, 'units'),
                    where('subdivision', 'in', ['A', 'B', 'C', 'D']),
                    orderBy('updatedAt', 'desc'),
                    orderBy(documentId(), 'desc'),
                    limit(FIRESTORE_PAGE_SIZE + 1),
                  ),
                );
              } catch (err) {
                if (!isMissingIndexError(err)) throw err;
                unitsSnap = await getDocs(
                  query(
                    collection(db, 'units'),
                    where('subdivision', 'in', ['A', 'B', 'C', 'D']),
                    limit(FIRESTORE_PAGE_SIZE + 1),
                  ),
                );
              }
              if (active && !unitsSnap.empty) {
                const sliced = slicePageDocs(unitsSnap.docs, FIRESTORE_PAGE_SIZE);
                const cloudUnits: Unit[] = sliced.items.map((d) => {
                  const data = d.data() as Record<string, unknown>;
                  return {
                    id: d.id,
                    code: String(data.code ?? d.id),
                    type: (data.type as UnitType) ?? 'Biệt thự song lập',
                    lotSpec: String(data.lotSpec ?? ''),
                    subdivision: (data.subdivision as SubdivisionId) ?? 'A',
                    price: String(data.price ?? '—'),
                    status: (data.status as UnitStatus) ?? 'Còn hàng',
                    viewType: String(data.viewType ?? ''),
                  };
                });
                setUnits(cloudUnits);
              }
            } catch {
              publicUnitsLoadedRef.current = false;
            }
          })(),
        );
      }

      if (needNews) {
        publicNewsLoadedRef.current = true;
        tasks.push(
          (async () => {
            try {
              const { loadPublishedContent } = await import('./publicDb');
              const { articles, clips } = await loadPublishedContent(db, view === 'public');
              if (!active) return;
              if (articles.length > 0) setNews(articles);
              if (view === 'public') setPublishedClips(clips);
            } catch {
              publicNewsLoadedRef.current = false;
            }
          })(),
        );
      }

      await Promise.all(tasks);
    }

    void loadPublicCatalogs().catch(() => {
      // Cached public catalogue remains usable when a chunk is unavailable.
    });
    return () => {
      active = false;
    };
  }, [siteConfigLoaded, siteConfig.hiddenSections, view]);

  // Load published video links on return to public view (even when news section is hidden)
  useEffect(() => {
    if (view !== 'public') {
      setPublishedClips([]);
      return;
    }
    if (!siteConfigLoaded) return;
    if (siteConfig.hiddenSections.includes('gallery')) return;
    let active = true;
    async function loadPublicVideos() {
      const { db, loadPublishedContent } = await import('./publicDb');
      if (!active) return;
      const { articles, clips } = await loadPublishedContent(db, true);
      if (!active) return;
      if (articles.length > 0 && !siteConfig.hiddenSections.includes('news')) {
        setNews(articles);
      }
      setPublishedClips(clips);
    }
    void loadPublicVideos().catch(() => {
      // Bundled videos remain playable if Firestore is unavailable.
    });
    return () => {
      active = false;
    };
  }, [view, siteConfigLoaded, siteConfig.hiddenSections]);

  // Customer portal sync: strictly scoped to active `customer` view and owner UID
  useEffect(() => {
    if (
      view !== 'customer' ||
      !authReady ||
      !user ||
      !user.emailVerified ||
      currentProfile?.isDemo ||
      !workspace
    ) {
      return;
    }
    const { db, collection, documentId, getDocs, limit, onSnapshot, orderBy, query, where } = workspace;
    let active = true;
    let unsubFavs: (() => void) | null = null;

    const mapFavoriteDocs = (docs: FirestoreCursor[]) =>
      docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId ?? user.uid),
          unitCode: String(data.unitCode ?? ''),
          subdivision: (data.subdivision as SubdivisionId) ?? 'A',
          unitType: (data.unitType as UnitType) ?? 'Biệt thự song lập',
          note: String(data.note ?? ''),
          createdLabel: 'Đã đồng bộ',
        };
      });

    const attachFavsListener = (useOrdered: boolean) => {
      const q = useOrdered
        ? query(
            collection(db, 'customerFavorites'),
            where('userId', '==', user.uid),
            orderBy('createdAt', 'desc'),
            orderBy(documentId(), 'desc'),
            limit(FIRESTORE_PAGE_SIZE),
          )
        : query(
            collection(db, 'customerFavorites'),
            where('userId', '==', user.uid),
            limit(FIRESTORE_PAGE_SIZE),
          );
      unsubFavs = onSnapshot(
        q,
        (snap) => {
          setCustomerFavorites(mapFavoriteDocs(snap.docs));
        },
        (error) => {
          if (useOrdered && isMissingIndexError(error) && active) {
            unsubFavs?.();
            attachFavsListener(false);
            return;
          }
          logFirestoreError(error, OperationType.LIST, 'customerFavorites');
        },
      );
    };

    attachFavsListener(true);

    // Load only this customer's own appointments (strictly enforced by firestore.rules `customerUid == request.auth.uid`)
    void (async () => {
      try {
        let aptSnap;
        try {
          aptSnap = await getDocs(
            query(
              collection(db, 'appointments'),
              where('customerUid', '==', user.uid),
              orderBy('createdAt', 'desc'),
              orderBy(documentId(), 'desc'),
              limit(FIRESTORE_PAGE_SIZE),
            ),
          );
        } catch (err) {
          if (!isMissingIndexError(err)) throw err;
          aptSnap = await getDocs(
            query(
              collection(db, 'appointments'),
              where('customerUid', '==', user.uid),
              limit(FIRESTORE_PAGE_SIZE),
            ),
          );
        }
        if (!active) return;
        setAppointments(
          aptSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              time: String(data.time ?? '09:00'),
              customerName: String(data.customerName ?? ''),
              customerUid: typeof data.customerUid === 'string' ? data.customerUid : user.uid,
              detail: String(data.detail ?? ''),
              status: (data.status as AppointmentStatus) ?? 'Hẹn xem dự án',
              subdivision: (data.subdivision as Appointment['subdivision']) ?? 'A',
            };
          }),
        );
      } catch (error) {
        logFirestoreError(error, OperationType.LIST, 'appointments');
      }
    })();

    return () => {
      active = false;
      unsubFavs?.();
    };
  }, [view, workspace, authReady, user, currentProfile?.isDemo]);

  // Partner portal sync: strictly scoped to active `partner` view and owner UID with pagination cursors
  useEffect(() => {
    if (
      view !== 'partner' ||
      !authReady ||
      !user ||
      !user.emailVerified ||
      currentProfile?.role !== 'partner' ||
      currentProfile.isDemo ||
      !workspace
    ) {
      return;
    }
    const { db, collection, documentId, getDocs, limit, orderBy, query, where } = workspace;
    let active = true;

    void Promise.all([
      (async () => {
        try {
          let snap: Awaited<ReturnType<typeof getDocs>>;
          let usedFallback = false;
          try {
            snap = await getDocs(
              query(
                collection(db, 'partnerReferrals'),
                where('partnerUid', '==', user.uid),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
          } catch (err) {
            if (!isMissingIndexError(err)) throw err;
            usedFallback = true;
            snap = await getDocs(
              query(
                collection(db, 'partnerReferrals'),
                where('partnerUid', '==', user.uid),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
          }
          if (!active) return;
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.partnerReferrals = sliced.lastItem;
          orderedFallbackRef.current.partnerReferrals = usedFallback;
          setPagination((prev) => ({
            ...prev,
            partnerReferrals: { hasMore: sliced.hasMore, loading: false },
          }));
          setPartnerReferrals(
            sliced.items.map((d) => {
              const data = d.data() as Record<string, unknown>;
              return {
                id: d.id,
                partnerUid: String(data.partnerUid ?? user.uid),
                partnerName: String(data.partnerName ?? ''),
                agencyName: String(data.agencyName ?? ''),
                customerName: String(data.customerName ?? ''),
                customerPhone: String(data.customerPhone ?? ''),
                unitCode: String(data.unitCode ?? ''),
                interest: String(data.interest ?? ''),
                status: (data.status as PartnerReferralStatus) ?? 'Mới gửi',
                commissionRate: String(data.commissionRate ?? '—'),
                createdLabel: 'Đã đồng bộ',
              };
            }),
          );
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'partnerReferrals');
        }
      })(),
      (async () => {
        try {
          let snap: Awaited<ReturnType<typeof getDocs>>;
          let usedFallback = false;
          try {
            snap = await getDocs(
              query(
                collection(db, 'listings'),
                where('authorUid', '==', user.uid),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
          } catch (err) {
            if (!isMissingIndexError(err)) throw err;
            usedFallback = true;
            snap = await getDocs(
              query(
                collection(db, 'listings'),
                where('authorUid', '==', user.uid),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
          }
          if (!active) return;
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.listings = sliced.lastItem;
          orderedFallbackRef.current.listings = usedFallback;
          setPagination((prev) => ({
            ...prev,
            listings: { hasMore: sliced.hasMore, loading: false },
          }));
          const myCloudListings: PropertyListing[] = sliced.items.map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              category: (data.category as ListingCategory) ?? 'Chuyển nhượng',
              projectName: String(data.projectName ?? 'Vinhomes Mỹ Lâm'),
              subdivision: (data.subdivision as SubdivisionId) ?? 'A',
              unitCode: String(data.unitCode ?? ''),
              title: String(data.title ?? ''),
              description: String(data.description ?? ''),
              priceLabel: String(data.priceLabel ?? 'Liên hệ'),
              areaLabel: String(data.areaLabel ?? ''),
              bedrooms: Number(data.bedrooms ?? 4),
              authorUid: String(data.authorUid ?? user.uid),
              authorName: String(data.authorName ?? currentProfile.displayName),
              authorRole: (data.authorRole as UserRole) ?? 'partner',
              agencyName: String(data.agencyName ?? currentProfile.agencyName),
              isMine: true,
              approvalStatus: (data.approvalStatus as ListingApprovalStatus) ?? 'Chờ duyệt',
              reviewNote: String(data.reviewNote ?? ''),
              reviewedBy: String(data.reviewedBy ?? ''),
              createdLabel: 'Đã đồng bộ',
              imageSrc: String(data.imageSrc ?? ''),
            };
          });
          setListings((prev) => {
            const others = prev.filter((item) => item.authorUid !== user.uid);
            return [...myCloudListings, ...others];
          });
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'listings');
        }
      })(),
    ]);

    return () => {
      active = false;
    };
  }, [
    view,
    workspace,
    authReady,
    user,
    currentProfile?.role,
    currentProfile?.isDemo,
    currentProfile?.displayName,
    currentProfile?.agencyName,
  ]);

  // Core Live Admin Sync: strictly gated on active `admin` view; only `leads` and `units` stay live
  useEffect(() => {
    if (view !== 'admin' || !authReady || !user || !isCloudAdmin || !workspace) return;
    const { db, collection, documentId, limit, onSnapshot, orderBy, query, where } = workspace;
    let active = true;

    // Merge server-side backed-up leads so 0% of public leads are ever lost if client Firestore failed
    void (async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/leads/backup', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!active || !res.ok) return;
        const body = (await res.json()) as {
          leads?: {
            id: string;
            clientId?: string;
            fullName: string;
            phone: string;
            source: Lead['source'];
            interest: string;
            assignee: string;
          }[];
        };
        const backupLeads = Array.isArray(body.leads) ? body.leads : [];
        if (backupLeads.length === 0) return;
        setLeads((prev) => {
          const existingIds = new Set(prev.map((l) => l.id));
          const missing: Lead[] = backupLeads
            .filter((b) => !existingIds.has(b.id) && !(b.clientId && existingIds.has(b.clientId)))
            .map((b) => ({
              id: b.clientId || b.id,
              fullName: b.fullName,
              phone: b.phone,
              source: b.source || 'Web dự án',
              interest: b.interest,
              status: 'Khách mới',
              assignee: b.assignee || 'Chưa giao',
              nextFollowUp: 'Cần gọi ngay',
              timeAgoLabel: 'Sao lưu máy chủ',
              notes: [],
            }));
          return missing.length > 0 ? [...missing, ...prev] : prev;
        });
      } catch {
        // optional backup endpoint
      }
    })();

    // Live page 1 of leads (ordered newest first, NO eager N+1 note queries!)
    const unsubLeads = onSnapshot(
      query(
        collection(db, 'leads'),
        orderBy('createdAt', 'desc'),
        orderBy(documentId(), 'desc'),
        limit(FIRESTORE_PAGE_SIZE + 1),
      ),
      (snap) => {
        const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
        if (!cursorsRef.current.leads) {
          cursorsRef.current.leads = sliced.lastItem;
          setPagination((prev) => ({
            ...prev,
            leads: { ...prev.leads, hasMore: sliced.hasMore },
          }));
        }
        const cloudLeads: Lead[] = sliced.items.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            fullName: String(data.fullName ?? ''),
            phone: String(data.phone ?? ''),
            source: (data.source as Lead['source']) ?? 'Web dự án',
            interest: String(data.interest ?? ''),
            status: (data.status as LeadStatus) ?? 'Khách mới',
            assignee: String(data.assignee ?? 'Chưa giao'),
            nextFollowUp: String(data.nextFollowUp ?? '—'),
            timeAgoLabel: 'Đồng bộ Cloud',
            notes: [],
          };
        });
        setLeads((prev) => {
          const notesById = new Map(prev.map((l) => [l.id, l.notes]));
          const hydratedPage1 = cloudLeads.map((cl) => ({
            ...cl,
            notes: notesById.get(cl.id) ?? cl.notes,
          }));
          const retainedTail = prev.filter(
            (l) => !cloudLeads.some((c) => c.id === l.id) && (l.timeAgoLabel === 'Sao lưu máy chủ' || l.timeAgoLabel === 'Đồng bộ Cloud'),
          );
          return mergeByKey(hydratedPage1, retainedTail, (l) => l.id);
        });
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'leads');
      },
    );

    // Live page 1 of units (graceful fallback if composite index for subdivision + updatedAt isn't deployed yet)
    let unsubUnits: (() => void) | null = null;
    const attachUnitsListener = (useOrdered: boolean) => {
      const q = useOrdered
        ? query(
            collection(db, 'units'),
            where('subdivision', 'in', ['A', 'B', 'C', 'D']),
            orderBy('updatedAt', 'desc'),
            orderBy(documentId(), 'desc'),
            limit(FIRESTORE_PAGE_SIZE + 1),
          )
        : query(
            collection(db, 'units'),
            where('subdivision', 'in', ['A', 'B', 'C', 'D']),
            limit(FIRESTORE_PAGE_SIZE + 1),
          );
      unsubUnits = onSnapshot(
        q,
        (snap) => {
          if (snap.empty) return;
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          orderedFallbackRef.current.units = !useOrdered;
          if (!cursorsRef.current.units) {
            cursorsRef.current.units = sliced.lastItem;
            setPagination((prev) => ({
              ...prev,
              units: { ...prev.units, hasMore: sliced.hasMore },
            }));
          }
          const page1Units: Unit[] = sliced.items.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              code: String(data.code ?? d.id),
              type: (data.type as UnitType) ?? 'Biệt thự song lập',
              lotSpec: String(data.lotSpec ?? ''),
              subdivision: (data.subdivision as SubdivisionId) ?? 'A',
              price: String(data.price ?? '—'),
              status: (data.status as UnitStatus) ?? 'Còn hàng',
              viewType: String(data.viewType ?? ''),
            };
          });
          setUnits((prev) =>
            prev.length > FIRESTORE_PAGE_SIZE
              ? mergeByKey(page1Units, prev, (u) => u.id)
              : page1Units,
          );
        },
        (error) => {
          if (useOrdered && isMissingIndexError(error) && active) {
            unsubUnits?.();
            attachUnitsListener(false);
            return;
          }
          logFirestoreError(error, OperationType.LIST, 'units');
        },
      );
    };
    attachUnitsListener(true);

    return () => {
      active = false;
      unsubLeads();
      unsubUnits?.();
    };
  }, [view, workspace, authReady, user, isCloudAdmin]);

  // Tab-scoped one-time paginated reads for secondary Admin collections (avoids 5 always-on listeners)
  useEffect(() => {
    if (view !== 'admin' || !authReady || !user || !isCloudAdmin || !workspace) return;
    const needed = getRequiredCollectionsForAdminTab(adminTab).filter(
      (col) => !adminLoadedCollectionsRef.current.has(col),
    );
    if (needed.length === 0) return;

    const { db, collection, documentId, getDocs, limit, orderBy, query } = workspace;
    let active = true;

    for (const col of needed) {
      adminLoadedCollectionsRef.current.add(col);
    }

    void Promise.all(
      needed.map(async (col) => {
        try {
          if (col === 'appointments') {
            const snap = await getDocs(
              query(
                collection(db, 'appointments'),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
            if (!active) return;
            const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
            cursorsRef.current.appointments = sliced.lastItem;
            setPagination((prev) => ({
              ...prev,
              appointments: { hasMore: sliced.hasMore, loading: false },
            }));
            setAppointments(
              sliced.items.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  time: String(data.time ?? '09:00'),
                  customerName: String(data.customerName ?? ''),
                  customerUid: typeof data.customerUid === 'string' ? data.customerUid : '',
                  detail: String(data.detail ?? ''),
                  status: (data.status as AppointmentStatus) ?? 'Hẹn xem dự án',
                  subdivision: (data.subdivision as Appointment['subdivision']) ?? 'A',
                };
              }),
            );
            return;
          }

          if (col === 'deals') {
            const snap = await getDocs(
              query(
                collection(db, 'deals'),
                orderBy('updatedAt', 'desc'),
                orderBy(documentId(), 'desc'),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
            if (!active) return;
            const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
            cursorsRef.current.deals = sliced.lastItem;
            setPagination((prev) => ({
              ...prev,
              deals: { hasMore: sliced.hasMore, loading: false },
            }));
            setDeals(
              sliced.items.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  unitCode: String(data.unitCode ?? ''),
                  customerName: String(data.customerName ?? ''),
                  stage: (data.stage as DealStage) ?? 'Booking',
                  valueLabel: String(data.valueLabel ?? ''),
                  staffName: String(data.staffName ?? ''),
                  updatedLabel: 'Đã đồng bộ',
                };
              }),
            );
            return;
          }

          if (col === 'users') {
            const snap = await getDocs(
              query(
                collection(db, 'users'),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
            if (!active) return;
            const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
            cursorsRef.current.accounts = sliced.lastItem;
            setPagination((prev) => ({
              ...prev,
              accounts: { hasMore: sliced.hasMore, loading: false },
            }));
            setAccounts(
              sliced.items.map((d) => {
                const data = d.data();
                return {
                  uid: d.id,
                  email: String(data.email ?? ''),
                  displayName: String(data.displayName ?? ''),
                  phone: String(data.phone ?? ''),
                  role: (data.role as UserRole) ?? 'customer',
                  requestedRole: data.requestedRole === 'partner' ? 'partner' : 'none',
                  agencyName: String(data.agencyName ?? ''),
                  partnerCode: String(data.partnerCode ?? ''),
                  status: data.status === 'pending' ? 'pending' : 'active',
                };
              }),
            );
            return;
          }

          if (col === 'partnerReferrals') {
            const snap = await getDocs(
              query(
                collection(db, 'partnerReferrals'),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
            if (!active) return;
            const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
            cursorsRef.current.partnerReferrals = sliced.lastItem;
            orderedFallbackRef.current.partnerReferrals = false;
            setPagination((prev) => ({
              ...prev,
              partnerReferrals: { hasMore: sliced.hasMore, loading: false },
            }));
            setPartnerReferrals(
              sliced.items.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  partnerUid: String(data.partnerUid ?? ''),
                  partnerName: String(data.partnerName ?? ''),
                  agencyName: String(data.agencyName ?? ''),
                  customerName: String(data.customerName ?? ''),
                  customerPhone: String(data.customerPhone ?? ''),
                  unitCode: String(data.unitCode ?? ''),
                  interest: String(data.interest ?? ''),
                  status: (data.status as PartnerReferralStatus) ?? 'Mới gửi',
                  commissionRate: String(data.commissionRate ?? '—'),
                  createdLabel: 'Đã đồng bộ',
                };
              }),
            );
            return;
          }

          if (col === 'listings') {
            const snap = await getDocs(
              query(
                collection(db, 'listings'),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                limit(FIRESTORE_PAGE_SIZE + 1),
              ),
            );
            if (!active) return;
            const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
            cursorsRef.current.listings = sliced.lastItem;
            orderedFallbackRef.current.listings = false;
            setPagination((prev) => ({
              ...prev,
              listings: { hasMore: sliced.hasMore, loading: false },
            }));
            setListings(
              sliced.items.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  category: (data.category as ListingCategory) ?? 'Chuyển nhượng',
                  projectName: String(data.projectName ?? 'Vinhomes Mỹ Lâm'),
                  subdivision: (data.subdivision as SubdivisionId) ?? 'A',
                  unitCode: String(data.unitCode ?? ''),
                  title: String(data.title ?? ''),
                  description: String(data.description ?? ''),
                  priceLabel: String(data.priceLabel ?? 'Liên hệ'),
                  areaLabel: String(data.areaLabel ?? ''),
                  bedrooms: Number(data.bedrooms ?? 4),
                  authorUid: String(data.authorUid ?? ''),
                  authorName: String(data.authorName ?? ''),
                  authorRole: (data.authorRole as UserRole) ?? 'partner',
                  agencyName: String(data.agencyName ?? ''),
                  isMine: String(data.authorUid ?? '') === user.uid,
                  approvalStatus: (data.approvalStatus as ListingApprovalStatus) ?? 'Chờ duyệt',
                  reviewNote: String(data.reviewNote ?? ''),
                  reviewedBy: String(data.reviewedBy ?? ''),
                  createdLabel: 'Đã đồng bộ',
                  imageSrc: String(data.imageSrc ?? ''),
                };
              }),
            );
            return;
          }

          if (col === 'news') {
            const snap = await getDocs(
              query(
                collection(db, 'news'),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                limit(FIRESTORE_PAGE_SIZE),
              ),
            );
            if (!active || snap.empty) return;
            setNews(
              snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  title: String(data.title ?? ''),
                  summary: String(data.summary ?? ''),
                  dateLabel: String(data.dateLabel ?? ''),
                  category: String(data.category ?? 'Dự án'),
                  published: Boolean(data.published),
                };
              }),
            );
          }
        } catch (error) {
          adminLoadedCollectionsRef.current.delete(col);
          logFirestoreError(error, OperationType.LIST, col);
        }
      }),
    );

    return () => {
      active = false;
    };
  }, [view, adminTab, workspace, authReady, user, isCloudAdmin]);

  // On-demand lazy loader for a single lead's care notes (eliminates N+1 snapshot reads)
  const loadLeadNotes = useCallback(
    async (leadId: string) => {
      if (!isCloudAdmin || !workspace || !leadId) return;
      const cleanId = sanitizeDocId(leadId);
      if (loadedLeadNoteIdsRef.current.has(cleanId)) return;
      loadedLeadNoteIdsRef.current.add(cleanId);
      setLoadingLeadNotesId(cleanId);
      try {
        const { db, collection, documentId, getDocs, limit, orderBy, query } = workspace;
        const notesSnap = await getDocs(
          query(
            collection(db, 'leads', cleanId, 'notes'),
            orderBy('createdAt', 'desc'),
            orderBy(documentId(), 'desc'),
            limit(LEAD_NOTES_PAGE_SIZE),
          ),
        );
        if (!notesSnap.empty) {
          const loadedNotes: LeadNote[] = notesSnap.docs.map((nd) => {
            const ndata = nd.data();
            return {
              id: nd.id,
              leadId: cleanId,
              timeLabel: String(ndata.timeLabel ?? ''),
              content: String(ndata.content ?? ''),
              authorName: String(ndata.authorName ?? 'Quản lý'),
              authorUid: typeof ndata.authorUid === 'string' ? ndata.authorUid : undefined,
            };
          });
          setLeads((prev) =>
            prev.map((item) =>
              item.id === leadId || item.id === cleanId
                ? { ...item, notes: mergeByKey(loadedNotes, item.notes, (n) => n.id) }
                : item,
            ),
          );
        }
      } catch {
        loadedLeadNoteIdsRef.current.delete(cleanId);
      } finally {
        setLoadingLeadNotesId((prev) => (prev === cleanId ? null : prev));
      }
    },
    [isCloudAdmin, workspace],
  );

  // Deterministic cursor-based pagination ("Tải thêm") for large collections
  const loadMoreCollection = useCallback(
    async (collectionKey: PaginationCollectionKey) => {
      const cursor = cursorsRef.current[collectionKey];
      if (!workspace || !cursor) return;
      setPagination((prev) => ({
        ...prev,
        [collectionKey]: { ...prev[collectionKey], loading: true },
      }));

      const { db, collection, documentId, getDocs, limit, orderBy, query, startAfter, where } = workspace;
      const useFallback = Boolean(orderedFallbackRef.current[collectionKey]);

      try {
        if (collectionKey === 'leads' && isCloudAdmin) {
          const snap = await getDocs(
            query(
              collection(db, 'leads'),
              orderBy('createdAt', 'desc'),
              orderBy(documentId(), 'desc'),
              startAfter(cursor),
              limit(FIRESTORE_PAGE_SIZE + 1),
            ),
          );
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.leads = sliced.lastItem;
          setPagination((prev) => ({
            ...prev,
            leads: { hasMore: sliced.hasMore, loading: false },
          }));
          const moreLeads: Lead[] = sliced.items.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              fullName: String(data.fullName ?? ''),
              phone: String(data.phone ?? ''),
              source: (data.source as Lead['source']) ?? 'Web dự án',
              interest: String(data.interest ?? ''),
              status: (data.status as LeadStatus) ?? 'Khách mới',
              assignee: String(data.assignee ?? 'Chưa giao'),
              nextFollowUp: String(data.nextFollowUp ?? '—'),
              timeAgoLabel: 'Đồng bộ Cloud',
              notes: [],
            };
          });
          setLeads((prev) => mergeByKey(prev, moreLeads, (l) => l.id));
          return;
        }

        if (collectionKey === 'units') {
          const q = useFallback
            ? query(
                collection(db, 'units'),
                where('subdivision', 'in', ['A', 'B', 'C', 'D']),
                startAfter(cursor),
                limit(FIRESTORE_PAGE_SIZE + 1),
              )
            : query(
                collection(db, 'units'),
                where('subdivision', 'in', ['A', 'B', 'C', 'D']),
                orderBy('updatedAt', 'desc'),
                orderBy(documentId(), 'desc'),
                startAfter(cursor),
                limit(FIRESTORE_PAGE_SIZE + 1),
              );
          const snap = await getDocs(q);
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.units = sliced.lastItem;
          setPagination((prev) => ({
            ...prev,
            units: { hasMore: sliced.hasMore, loading: false },
          }));
          const moreUnits: Unit[] = sliced.items.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              code: String(data.code ?? d.id),
              type: (data.type as UnitType) ?? 'Biệt thự song lập',
              lotSpec: String(data.lotSpec ?? ''),
              subdivision: (data.subdivision as SubdivisionId) ?? 'A',
              price: String(data.price ?? '—'),
              status: (data.status as UnitStatus) ?? 'Còn hàng',
              viewType: String(data.viewType ?? ''),
            };
          });
          setUnits((prev) => mergeByKey(prev, moreUnits, (u) => u.id));
          return;
        }

        if (collectionKey === 'appointments' && isCloudAdmin) {
          const snap = await getDocs(
            query(
              collection(db, 'appointments'),
              orderBy('createdAt', 'desc'),
              orderBy(documentId(), 'desc'),
              startAfter(cursor),
              limit(FIRESTORE_PAGE_SIZE + 1),
            ),
          );
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.appointments = sliced.lastItem;
          setPagination((prev) => ({
            ...prev,
            appointments: { hasMore: sliced.hasMore, loading: false },
          }));
          const moreApts: Appointment[] = sliced.items.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              time: String(data.time ?? '09:00'),
              customerName: String(data.customerName ?? ''),
              customerUid: typeof data.customerUid === 'string' ? data.customerUid : '',
              detail: String(data.detail ?? ''),
              status: (data.status as AppointmentStatus) ?? 'Hẹn xem dự án',
              subdivision: (data.subdivision as Appointment['subdivision']) ?? 'A',
            };
          });
          setAppointments((prev) => mergeByKey(prev, moreApts, (a) => a.id));
          return;
        }

        if (collectionKey === 'deals' && isCloudAdmin) {
          const snap = await getDocs(
            query(
              collection(db, 'deals'),
              orderBy('updatedAt', 'desc'),
              orderBy(documentId(), 'desc'),
              startAfter(cursor),
              limit(FIRESTORE_PAGE_SIZE + 1),
            ),
          );
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.deals = sliced.lastItem;
          setPagination((prev) => ({
            ...prev,
            deals: { hasMore: sliced.hasMore, loading: false },
          }));
          const moreDeals: Deal[] = sliced.items.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              unitCode: String(data.unitCode ?? ''),
              customerName: String(data.customerName ?? ''),
              stage: (data.stage as DealStage) ?? 'Booking',
              valueLabel: String(data.valueLabel ?? ''),
              staffName: String(data.staffName ?? ''),
              updatedLabel: 'Đã đồng bộ',
            };
          });
          setDeals((prev) => mergeByKey(prev, moreDeals, (d) => d.id));
          return;
        }

        if (collectionKey === 'accounts' && isCloudAdmin) {
          const snap = await getDocs(
            query(
              collection(db, 'users'),
              orderBy('createdAt', 'desc'),
              orderBy(documentId(), 'desc'),
              startAfter(cursor),
              limit(FIRESTORE_PAGE_SIZE + 1),
            ),
          );
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.accounts = sliced.lastItem;
          setPagination((prev) => ({
            ...prev,
            accounts: { hasMore: sliced.hasMore, loading: false },
          }));
          const moreAccounts: UserAccountProfile[] = sliced.items.map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              email: String(data.email ?? ''),
              displayName: String(data.displayName ?? ''),
              phone: String(data.phone ?? ''),
              role: (data.role as UserRole) ?? 'customer',
              requestedRole: data.requestedRole === 'partner' ? 'partner' : 'none',
              agencyName: String(data.agencyName ?? ''),
              partnerCode: String(data.partnerCode ?? ''),
              status: data.status === 'pending' ? 'pending' : 'active',
            };
          });
          setAccounts((prev) => mergeByKey(prev, moreAccounts, (a) => a.uid));
          return;
        }

        if (collectionKey === 'partnerReferrals' && (isCloudAdmin || (user && currentProfile?.role === 'partner'))) {
          const q = isCloudAdmin
            ? query(
                collection(db, 'partnerReferrals'),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                startAfter(cursor),
                limit(FIRESTORE_PAGE_SIZE + 1),
              )
            : useFallback
              ? query(
                  collection(db, 'partnerReferrals'),
                  where('partnerUid', '==', user!.uid),
                  startAfter(cursor),
                  limit(FIRESTORE_PAGE_SIZE + 1),
                )
              : query(
                  collection(db, 'partnerReferrals'),
                  where('partnerUid', '==', user!.uid),
                  orderBy('createdAt', 'desc'),
                  orderBy(documentId(), 'desc'),
                  startAfter(cursor),
                  limit(FIRESTORE_PAGE_SIZE + 1),
                );
          const snap = await getDocs(q);
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.partnerReferrals = sliced.lastItem;
          setPagination((prev) => ({
            ...prev,
            partnerReferrals: { hasMore: sliced.hasMore, loading: false },
          }));
          const moreRefs: PartnerReferral[] = sliced.items.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              partnerUid: String(data.partnerUid ?? ''),
              partnerName: String(data.partnerName ?? ''),
              agencyName: String(data.agencyName ?? ''),
              customerName: String(data.customerName ?? ''),
              customerPhone: String(data.customerPhone ?? ''),
              unitCode: String(data.unitCode ?? ''),
              interest: String(data.interest ?? ''),
              status: (data.status as PartnerReferralStatus) ?? 'Mới gửi',
              commissionRate: String(data.commissionRate ?? '—'),
              createdLabel: 'Đã đồng bộ',
            };
          });
          setPartnerReferrals((prev) => mergeByKey(prev, moreRefs, (r) => r.id));
          return;
        }

        if (collectionKey === 'listings' && (isCloudAdmin || (user && currentProfile?.role === 'partner'))) {
          const q = isCloudAdmin
            ? query(
                collection(db, 'listings'),
                orderBy('createdAt', 'desc'),
                orderBy(documentId(), 'desc'),
                startAfter(cursor),
                limit(FIRESTORE_PAGE_SIZE + 1),
              )
            : useFallback
              ? query(
                  collection(db, 'listings'),
                  where('authorUid', '==', user!.uid),
                  startAfter(cursor),
                  limit(FIRESTORE_PAGE_SIZE + 1),
                )
              : query(
                  collection(db, 'listings'),
                  where('authorUid', '==', user!.uid),
                  orderBy('createdAt', 'desc'),
                  orderBy(documentId(), 'desc'),
                  startAfter(cursor),
                  limit(FIRESTORE_PAGE_SIZE + 1),
                );
          const snap = await getDocs(q);
          const sliced = slicePageDocs(snap.docs, FIRESTORE_PAGE_SIZE);
          cursorsRef.current.listings = sliced.lastItem;
          setPagination((prev) => ({
            ...prev,
            listings: { hasMore: sliced.hasMore, loading: false },
          }));
          const moreListings: PropertyListing[] = sliced.items.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              category: (data.category as ListingCategory) ?? 'Chuyển nhượng',
              projectName: String(data.projectName ?? 'Vinhomes Mỹ Lâm'),
              subdivision: (data.subdivision as SubdivisionId) ?? 'A',
              unitCode: String(data.unitCode ?? ''),
              title: String(data.title ?? ''),
              description: String(data.description ?? ''),
              priceLabel: String(data.priceLabel ?? 'Liên hệ'),
              areaLabel: String(data.areaLabel ?? ''),
              bedrooms: Number(data.bedrooms ?? 4),
              authorUid: String(data.authorUid ?? ''),
              authorName: String(data.authorName ?? ''),
              authorRole: (data.authorRole as UserRole) ?? 'partner',
              agencyName: String(data.agencyName ?? ''),
              isMine: String(data.authorUid ?? '') === (user?.uid ?? ''),
              approvalStatus: (data.approvalStatus as ListingApprovalStatus) ?? 'Chờ duyệt',
              reviewNote: String(data.reviewNote ?? ''),
              reviewedBy: String(data.reviewedBy ?? ''),
              createdLabel: 'Đã đồng bộ',
              imageSrc: String(data.imageSrc ?? ''),
            };
          });
          setListings((prev) => mergeByKey(prev, moreListings, (l) => l.id));
        }
      } catch (error) {
        logFirestoreError(error, OperationType.LIST, collectionKey);
        setPagination((prev) => ({
          ...prev,
          [collectionKey]: { ...prev[collectionKey], loading: false },
        }));
      }
    },
    [workspace, isCloudAdmin, user, currentProfile?.role],
  );

  const navigate = useCallback((nextView: AppView, tab?: AdminTab) => {
    setView(nextView);
    if (tab) setAdminTabState(tab);
    const targetTab = tab ?? 'dashboard';
    const nextPath = buildPathForRoute(nextView, targetTab, 'overview');
    const currentUrl = `${window.location.pathname}${window.location.hash}`;
    if (currentUrl !== nextPath) {
      window.history.pushState({ view: nextView, tab: targetTab }, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: nextView === 'public' ? 'smooth' : 'auto' });
  }, []);

  const setAdminTab = useCallback(
    (tab: AdminTab) => {
      navigate('admin', tab);
    },
    [navigate],
  );

  const setPartnerTab = useCallback((tab: PartnerTab) => {
    setPartnerTabState(tab);
    const nextPath = buildPathForRoute('partner', 'dashboard', tab);
    const currentUrl = `${window.location.pathname}${window.location.hash}`;
    if (currentUrl !== nextPath) {
      window.history.pushState({ view: 'partner', partnerTab: tab }, '', nextPath);
    }
  }, []);

  const signInWithGoogleForRole = useCallback(
    async (preferredRole: UserRole, agencyName = '') => {
      setAuthError(null);
      setAuthNotice(null);
      try {
        const result = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
        const signedUser = result.user;
        if (!signedUser.emailVerified) {
          setAuthError('Tài khoản Google chưa xác minh email.');
          return;
        }

        const { db, doc, getDoc, setDoc, serverTimestamp, updateDoc } = await loadWorkspaceDb();
        let adminVerified =
          signedUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        if (!adminVerified) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', signedUser.uid));
            adminVerified = adminSnap.exists();
          } catch {
            adminVerified = false;
          }
        }
        setIsCloudAdmin(adminVerified);

        // Fetch or bootstrap user profile in Firestore (self-registration locked to 'customer')
        const userRef = doc(db, 'users', signedUser.uid);
        let resolvedProfile: UserAccountProfile;
        try {
          const existingSnap = await getDoc(userRef);
          if (existingSnap.exists()) {
            const data = existingSnap.data();
            const resolvedRole: UserRole = adminVerified
              ? 'admin'
              : data.role === 'partner' && data.status === 'active'
                ? 'partner'
                : 'customer';
            resolvedProfile = {
              uid: signedUser.uid,
              email: String(data.email ?? signedUser.email ?? ''),
              displayName: String(data.displayName ?? signedUser.displayName ?? 'Thành viên'),
              phone: String(data.phone ?? ''),
              role: resolvedRole,
              requestedRole: data.requestedRole === 'partner' ? 'partner' : 'none',
              agencyName: String(data.agencyName ?? agencyName),
              partnerCode: String(data.partnerCode ?? ''),
              status: data.status === 'pending' ? 'pending' : 'active',
              isDemo: false,
            };

            if (preferredRole === 'partner' && resolvedRole === 'customer' && data.requestedRole !== 'partner') {
              await updateDoc(userRef, {
                requestedRole: 'partner',
                agencyName: agencyName.trim().slice(0, 120),
                updatedAt: serverTimestamp(),
              });
              resolvedProfile.requestedRole = 'partner';
              resolvedProfile.agencyName = agencyName.trim().slice(0, 120);
            }
          } else {
            const cleanDisplay = (signedUser.displayName || 'Thành viên Vinhomes Mỹ Lâm').trim().slice(0, 100);
            const cleanAgency = agencyName.trim().slice(0, 120);
            const newProfileRole: UserRole = adminVerified ? 'admin' : 'customer';
            await setDoc(userRef, {
              uid: signedUser.uid,
              email: (signedUser.email || 'member@example.com').slice(0, 120),
              displayName: cleanDisplay,
              phone: '',
              role: newProfileRole,
              requestedRole: !adminVerified && preferredRole === 'partner' ? 'partner' : 'none',
              agencyName: cleanAgency,
              partnerCode: '',
              status: 'active',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            resolvedProfile = {
              uid: signedUser.uid,
              email: signedUser.email || '',
              displayName: cleanDisplay,
              phone: '',
              role: newProfileRole,
              requestedRole: !adminVerified && preferredRole === 'partner' ? 'partner' : 'none',
              agencyName: cleanAgency,
              partnerCode: '',
              status: 'active',
              isDemo: false,
            };
          }
        } catch {
          resolvedProfile = {
            uid: signedUser.uid,
            email: signedUser.email || '',
            displayName: signedUser.displayName || 'Thành viên Vinhomes Mỹ Lâm',
            phone: '',
            role: adminVerified ? 'admin' : 'customer',
            requestedRole: !adminVerified && preferredRole === 'partner' ? 'partner' : 'none',
            agencyName: agencyName.trim().slice(0, 120),
            partnerCode: '',
            status: 'active',
            isDemo: false,
          };
        }

        setCurrentProfile(resolvedProfile);

        // Enforce strict role routing: never allow unapproved self-escalation
        if (preferredRole === 'admin' && resolvedProfile.role !== 'admin') {
          setAuthNotice(
            'Tài khoản Google này chưa được cấp quyền Quản trị viên. Đã chuyển vào Cổng Khách hàng theo đúng phân quyền.',
          );
          navigate('customer');
          return;
        }
        if (preferredRole === 'partner' && resolvedProfile.role !== 'partner' && resolvedProfile.role !== 'admin') {
          setAuthNotice(
            'Yêu cầu đăng ký Đối tác phân phối đã được gửi tới Quản trị viên phê duyệt. Trong lúc chờ duyệt, anh/chị có thể xem Cổng Khách hàng.',
          );
          navigate('customer');
          return;
        }

        const targetView =
          resolvedProfile.role === 'admin' && preferredRole !== 'admin'
            ? resolvePortalViewForRole(preferredRole)
            : resolvePortalViewForRole(resolvedProfile.role);
        navigate(targetView, 'dashboard');
      } catch {
        setAuthError(
          'Không thể mở cửa sổ đăng nhập Google. Anh/chị có thể chọn chế độ trải nghiệm nhanh cho từng đối tượng ở bên dưới.',
        );
      }
    },
    [navigate],
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithGoogleForRole('admin');
  }, [signInWithGoogleForRole]);

  const enterDemoRole = useCallback(
    (role: UserRole) => {
      if (!demoModeEnabled) {
        setAuthError('Chế độ xem thử không khả dụng trên bản vận hành chính thức. Vui lòng đăng nhập bằng Google.');
        return;
      }
      setAuthError(null);
      setAuthNotice(null);
      const demoProfile = getDemoProfileForRole(role);
      setCurrentProfile(demoProfile);
      setCustomerTab('overview');
      setPartnerTab('overview');
      navigate(resolvePortalViewForRole(role), 'dashboard');
    },
    [demoModeEnabled, navigate],
  );

  const enterDemoAdmin = useCallback(() => {
    enterDemoRole('admin');
  }, [enterDemoRole]);

  const resetSensitiveSessionState = useCallback(() => {
    const cleanDefaults = getDefaultLocalState(demoModeEnabled);
    setLeads(cleanDefaults.leads);
    setAppointments(cleanDefaults.appointments);
    setDeals(cleanDefaults.deals);
    setAccounts(cleanDefaults.accounts);
    setCustomerFavorites(cleanDefaults.customerFavorites);
    setPartnerReferrals(cleanDefaults.partnerReferrals);
    setTasks(cleanDefaults.tasks);
    setChatMessages(cleanDefaults.chatMessages);
    setNotifications(cleanDefaults.notifications);
    setListings(cleanDefaults.listings);
    cursorsRef.current = {};
    orderedFallbackRef.current = {};
    loadedLeadNoteIdsRef.current.clear();
    adminLoadedCollectionsRef.current.clear();
    setPagination(INITIAL_PAGINATION_STATE);
    try {
      window.localStorage.removeItem(LEGACY_PII_STORAGE_KEY);
      if (!demoModeEnabled) {
        window.localStorage.removeItem(DEMO_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [demoModeEnabled]);

  const logout = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    setCurrentProfile(null);
    setIsCloudAdmin(false);
    resetSensitiveSessionState();
    if (auth.currentUser) {
      await signOut(auth);
    }
    navigate('public');
  }, [navigate, resetSensitiveSessionState]);

  // Layer 7: Automatic idle logout after 30 minutes of inactivity (configurable via VITE_IDLE_LOGOUT_MINUTES)
  useEffect(() => {
    if (!currentProfile) return;
    const idleMs = getIdleLogoutMs();
    const idleMinutes = getIdleLogoutMinutes();
    let timerId = window.setTimeout(() => {}, idleMs);

    const triggerIdleLogout = async () => {
      setCurrentProfile(null);
      setIsCloudAdmin(false);
      resetSensitiveSessionState();
      if (auth.currentUser) {
        try {
          await signOut(auth);
        } catch {
          // ignore sign-out error on expired session
        }
      }
      setAuthNotice(
        `Phiên làm việc đã tự động đăng xuất sau ${idleMinutes} phút không thao tác để bảo vệ tài khoản.`,
      );
      navigate('login');
    };

    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        void triggerIdleLogout();
      }, idleMs);
    };

    const events: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
    ];
    resetTimer();
    for (const evt of events) {
      window.addEventListener(evt, resetTimer, { passive: true });
    }

    return () => {
      window.clearTimeout(timerId);
      for (const evt of events) {
        window.removeEventListener(evt, resetTimer);
      }
    };
  }, [currentProfile, navigate, resetSensitiveSessionState]);

  const submitPublicLead = useCallback(
    async (payload: { fullName: string; phone: string; interest: string }) => {
      const uuid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const leadId = sanitizeDocId(`lead-${uuid}`);
      const nowTime = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const assignee = siteConfig.defaultAssignee.trim() || 'Chưa giao';
      const attribution = readSessionAttribution();
      const resolvedSource = resolveLeadSourceFromAttribution(attribution, 'Web dự án');
      const enrichedInterest = buildInterestWithAttribution(payload.interest, attribution, 160);

      const newLead: Lead = {
        id: leadId,
        fullName: payload.fullName.trim().slice(0, 100),
        phone: payload.phone.trim().slice(0, 20),
        source: resolvedSource,
        interest: enrichedInterest,
        status: 'Khách mới',
        assignee,
        nextFollowUp: 'Cần gọi ngay',
        timeAgoLabel: 'Vừa xong',
        notes: [
          {
            id: `note-${Date.now()}`,
            leadId,
            timeLabel: nowTime,
            content: `Khách để lại thông tin trên form web dự án (${enrichedInterest}).`,
            authorName: 'Hệ thống',
          },
        ],
      };

      await waitForLeadReceipt(
        loadWorkspaceDb().then(({ db, doc, setDoc, serverTimestamp }) =>
          setDoc(doc(db, 'leads', leadId), {
            fullName: newLead.fullName,
            phone: newLead.phone,
            source: newLead.source,
            interest: newLead.interest,
            status: 'Khách mới',
            assignee: newLead.assignee,
            nextFollowUp: newLead.nextFollowUp,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        ),
        fetch('/api/leads/public', {
          method: 'POST',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: leadId,
            fullName: newLead.fullName,
            phone: newLead.phone,
            interest: newLead.interest,
            source: newLead.source,
            assignee: newLead.assignee,
          }),
        }),
      );

      setLeads((prev) => [newLead, ...prev]);
      return newLead;
    },
    [siteConfig.defaultAssignee],
  );

  const toggleFavoriteUnit = useCallback(
    async (unit: Unit, note = '') => {
      const ownerId = currentProfile?.uid || 'customer-demo-1';
      const existingFav = customerFavorites.find(
        (f) => f.unitCode === unit.code && f.userId === ownerId,
      );

      if (existingFav) {
        setCustomerFavorites((prev) => prev.filter((f) => f.id !== existingFav.id));
        if (user && user.emailVerified && !currentProfile?.isDemo) {
          try {
            const { db, doc, deleteDoc } = await loadWorkspaceDb();
            await deleteDoc(doc(db, 'customerFavorites', sanitizeDocId(existingFav.id)));
          } catch {
            // ignore if only local
          }
        }
        return;
      }

      const favId = sanitizeDocId(`fav-${ownerId}-${unit.code}`);
      const nextFav: CustomerFavorite = {
        id: favId,
        userId: ownerId,
        unitCode: unit.code,
        subdivision: unit.subdivision,
        unitType: unit.type,
        note: note.trim().slice(0, 200) || `${unit.lotSpec} · ${unit.viewType}`,
        createdLabel: 'Vừa lưu',
      };
      setCustomerFavorites((prev) => [nextFav, ...prev]);

      if (user && user.emailVerified && !currentProfile?.isDemo) {
        try {
          const { db, doc, setDoc, serverTimestamp } = await loadWorkspaceDb();
          await setDoc(doc(db, 'customerFavorites', favId), {
            userId: user.uid,
            unitCode: nextFav.unitCode,
            subdivision: nextFav.subdivision,
            unitType: nextFav.unitType,
            note: nextFav.note,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `customerFavorites/${favId}`);
        }
      }
    },
    [currentProfile, customerFavorites, user],
  );

  const bookCustomerVisit = useCallback(
    async (payload: { time: string; subdivision: SubdivisionId | 'Tất cả'; detail: string }) => {
      const id = sanitizeDocId(`apt-${Date.now()}`);
      const customerName = currentProfile?.displayName || 'Khách hàng mẫu';
      const nextApt: Appointment = {
        id,
        time: payload.time.trim().slice(0, 20),
        customerName: customerName.slice(0, 100),
        customerUid: currentProfile?.uid,
        detail: payload.detail.trim().slice(0, 160),
        status: 'Hẹn xem dự án',
        subdivision: payload.subdivision,
      };
      setAppointments((prev) => [nextApt, ...prev]);

      if (user && user.emailVerified && !currentProfile?.isDemo) {
        try {
          const { db, doc, setDoc, serverTimestamp } = await loadWorkspaceDb();
          await setDoc(doc(db, 'appointments', id), {
            time: nextApt.time,
            customerName: nextApt.customerName,
            customerUid: user.uid,
            detail: nextApt.detail,
            status: 'Hẹn xem dự án',
            subdivision: nextApt.subdivision,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `appointments/${id}`);
        }
      }

      return nextApt;
    },
    [currentProfile, user],
  );

  const submitPartnerReferral = useCallback(
    async (payload: {
      customerName: string;
      customerPhone: string;
      unitCode: string;
      interest: string;
    }) => {
      const refId = sanitizeDocId(`ref-${Date.now()}`);
      const partnerUid = currentProfile?.uid || 'partner-demo-1';
      const partnerName = currentProfile?.displayName || 'Đối tác mẫu 1';
      const agencyName = currentProfile?.agencyName || 'Đại lý F1 mẫu';
      const cleanUnit = payload.unitCode.trim().toUpperCase().slice(0, 24);
      const commissionRate = '—';

      const newRef: PartnerReferral = {
        id: refId,
        partnerUid,
        partnerName,
        agencyName,
        customerName: payload.customerName.trim().slice(0, 100),
        customerPhone: payload.customerPhone.trim().slice(0, 20),
        unitCode: cleanUnit,
        interest: payload.interest.trim().slice(0, 160),
        status: 'Mới gửi',
        commissionRate,
        createdLabel: 'Vừa gửi',
      };

      setPartnerReferrals((prev) => [newRef, ...prev]);

      // Also sync into Admin CRM leads immediately so Admin sees partner-referred customers
      const leadId = sanitizeDocId(`lead-partner-${Date.now()}`);
      const nowTime = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const syncedLead: Lead = {
        id: leadId,
        fullName: newRef.customerName,
        phone: newRef.customerPhone,
        source: 'Đối tác',
        interest: cleanUnit ? `${cleanUnit} · ${newRef.interest}` : newRef.interest,
        status: 'Khách mới',
        assignee: siteConfig.defaultAssignee.trim() || 'Nhân viên 1',
        nextFollowUp: 'Xác nhận giữ chỗ đối tác',
        timeAgoLabel: 'Vừa gửi',
        notes: [
          {
            id: `note-${Date.now()}`,
            leadId,
            timeLabel: nowTime,
            content: `Đối tác ${partnerName} (${agencyName}) đăng ký khách giới thiệu${cleanUnit ? ` cho căn ${cleanUnit}` : ''}.`,
            authorName: 'Cổng Đối tác',
          },
        ],
      };
      setLeads((prev) => [syncedLead, ...prev]);

      if (user && user.emailVerified && !currentProfile?.isDemo && (currentProfile?.role === 'partner' || isCloudAdmin)) {
        try {
          const { db, doc, serverTimestamp, writeBatch } = await loadWorkspaceDb();
          const batch = writeBatch(db);
          batch.set(doc(db, 'partnerReferrals', refId), {
            partnerUid: user.uid,
            partnerName: newRef.partnerName,
            agencyName: newRef.agencyName,
            customerName: newRef.customerName,
            customerPhone: newRef.customerPhone,
            unitCode: newRef.unitCode,
            interest: newRef.interest,
            status: 'Mới gửi',
            commissionRate: newRef.commissionRate,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'leads', leadId), {
            fullName: syncedLead.fullName,
            phone: syncedLead.phone,
            source: 'Đối tác',
            interest: syncedLead.interest.slice(0, 160),
            status: 'Khách mới',
            assignee: syncedLead.assignee,
            nextFollowUp: syncedLead.nextFollowUp,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `batch/partnerReferrals/${refId}`);
        }
      }

      return newRef;
    },
    [currentProfile, isCloudAdmin, siteConfig.defaultAssignee, user],
  );

  const updatePartnerReferralStatus = useCallback(
    async (id: string, status: PartnerReferralStatus) => {
      const current = partnerReferrals.find((r) => r.id === id);
      if (current && current.status === status) return;
      setPartnerReferrals((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      if (isCloudAdmin) {
        try {
          const { db, doc, updateDoc, serverTimestamp } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'partnerReferrals', sanitizeDocId(id)), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // ignore local seed doc
        }
      }
    },
    [isCloudAdmin, partnerReferrals],
  );

  const approvePartnerAccount = useCallback(
    async (uid: string) => {
      const code = `ML-F1-${String(Math.floor(100 + Math.random() * 899))}`;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.uid === uid
            ? {
                ...acc,
                role: 'partner',
                requestedRole: 'none',
                partnerCode: acc.partnerCode || code,
                status: 'active',
              }
            : acc,
        ),
      );
      if (isCloudAdmin) {
        try {
          const { db, doc, updateDoc, serverTimestamp } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'users', sanitizeDocId(uid)), {
            role: 'partner',
            requestedRole: 'none',
            partnerCode: code,
            status: 'active',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // ignore local seed doc
        }
      }
    },
    [isCloudAdmin],
  );

  const updateAccountRole = useCallback(
    async (uid: string, role: UserRole) => {
      const targetAcc = accounts.find((a) => a.uid === uid);
      if (targetAcc && targetAcc.role === role && targetAcc.requestedRole === 'none' && targetAcc.status === 'active') {
        return;
      }
      const partnerCode =
        role === 'partner'
          ? targetAcc?.partnerCode || `ML-F1-${String(Math.floor(100 + Math.random() * 899))}`
          : '';
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.uid === uid
            ? {
                ...acc,
                role,
                requestedRole: 'none',
                status: 'active',
                partnerCode,
              }
            : acc,
        ),
      );
      if (isCloudAdmin) {
        const cleanUid = sanitizeDocId(uid);
        try {
          const { db, doc, serverTimestamp, writeBatch } = await loadWorkspaceDb();
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', cleanUid), {
            role,
            requestedRole: 'none',
            status: 'active',
            partnerCode,
            updatedAt: serverTimestamp(),
          });
          if (role === 'admin') {
            batch.set(doc(db, 'admins', cleanUid), {
              email: (targetAcc?.email || 'admin@vinhomes-mylam.vn').slice(0, 120),
              role: 'Quản lý',
              displayName: (targetAcc?.displayName || 'Quản trị viên').slice(0, 80),
              createdAt: serverTimestamp(),
            });
          } else {
            batch.delete(doc(db, 'admins', cleanUid));
          }
          await batch.commit();
        } catch {
          // ignore local seed doc
        }
      }
    },
    [accounts, isCloudAdmin],
  );

  const updateUnitStatus = useCallback(
    async (unitId: string, status: UnitStatus) => {
      const target = units.find((u) => u.id === unitId);
      if (target && target.status === status) return;
      setUnits((prev) => prev.map((u) => (u.id === unitId ? { ...u, status } : u)));
      if (isCloudAdmin && target) {
        try {
          const { db, doc, updateDoc, serverTimestamp } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'units', sanitizeDocId(unitId)), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `units/${unitId}`);
        }
      }
    },
    [isCloudAdmin, units],
  );

  const updateUnitPrice = useCallback(
    async (unitId: string, price: string) => {
      const cleanPrice = price.trim().slice(0, 40) || '—';
      const target = units.find((u) => u.id === unitId);
      if (target && target.price === cleanPrice) return;
      setUnits((prev) => prev.map((u) => (u.id === unitId ? { ...u, price: cleanPrice } : u)));
      if (isCloudAdmin && target) {
        try {
          const { db, doc, updateDoc, serverTimestamp } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'units', sanitizeDocId(unitId)), {
            price: cleanPrice,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `units/${unitId}`);
        }
      }
    },
    [isCloudAdmin, units],
  );

  const addUnit = useCallback(
    async (payload: {
      code: string;
      type: UnitType;
      lotSpec: string;
      subdivision: SubdivisionId;
      price: string;
      status: UnitStatus;
      viewType: string;
    }) => {
      const code = payload.code.trim().toUpperCase();
      const id = sanitizeDocId(code);
      const nextUnit: Unit = {
        id,
        code,
        type: payload.type,
        lotSpec: payload.lotSpec.trim(),
        subdivision: payload.subdivision,
        price: payload.price.trim() || '—',
        status: payload.status,
        viewType: payload.viewType.trim(),
      };
      setUnits((prev) => [nextUnit, ...prev.filter((u) => u.id !== id)]);
      if (isCloudAdmin) {
        try {
          const { db, doc, setDoc, serverTimestamp } = await loadWorkspaceDb();
          await setDoc(doc(db, 'units', id), {
            code: nextUnit.code,
            type: nextUnit.type,
            lotSpec: nextUnit.lotSpec,
            subdivision: nextUnit.subdivision,
            price: nextUnit.price,
            status: nextUnit.status,
            viewType: nextUnit.viewType,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `units/${id}`);
        }
      }
    },
    [isCloudAdmin],
  );

  const updateLead = useCallback(
    async (
      leadId: string,
      patch: Partial<Pick<Lead, 'status' | 'assignee' | 'nextFollowUp' | 'interest'>>,
    ) => {
      const target = leads.find((l) => l.id === leadId);
      if (target && !hasRecordChanges(target, patch)) return;
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, ...patch } : l)));
      if (isCloudAdmin) {
        try {
          const { db, doc, updateDoc, serverTimestamp } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'leads', sanitizeDocId(leadId)), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Document might only exist locally until seeded
        }
      }
    },
    [isCloudAdmin, leads],
  );

  const addLeadNote = useCallback(
    async (leadId: string, content: string) => {
      const nowTime = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const noteId = sanitizeDocId(`note-${Date.now()}`);
      const cleanLeadId = sanitizeDocId(leadId);
      const authorName = user?.displayName || currentProfile?.displayName || 'Quản lý';
      const newNote: LeadNote = {
        id: noteId,
        leadId,
        timeLabel: nowTime,
        content: content.trim().slice(0, 500),
        authorName,
        authorUid: user?.uid,
      };
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, notes: [...l.notes, newNote] } : l)),
      );
      if (isCloudAdmin && user) {
        try {
          const { db, doc, serverTimestamp, writeBatch } = await loadWorkspaceDb();
          const batch = writeBatch(db);
          batch.set(doc(db, 'leads', cleanLeadId, 'notes', noteId), {
            leadId: cleanLeadId,
            timeLabel: newNote.timeLabel,
            content: newNote.content,
            authorName: newNote.authorName,
            authorUid: user.uid,
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'leads', cleanLeadId), {
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch {
          // Skip if parent doc isn't yet synced in cloud
        }
      }
    },
    [isCloudAdmin, user, currentProfile?.displayName],
  );

  const addAppointment = useCallback(
    async (payload: Omit<Appointment, 'id'>) => {
      const id = sanitizeDocId(`apt-${Date.now()}`);
      const customerUid = payload.customerUid ? sanitizeDocId(payload.customerUid) : '';
      const next: Appointment = { id, ...payload, customerUid };
      setAppointments((prev) => [next, ...prev]);
      if (isCloudAdmin) {
        try {
          const { db, doc, setDoc, serverTimestamp } = await loadWorkspaceDb();
          await setDoc(doc(db, 'appointments', id), {
            time: payload.time.trim().slice(0, 20),
            customerName: payload.customerName.trim().slice(0, 100),
            customerUid,
            detail: payload.detail.trim().slice(0, 160),
            status: payload.status,
            subdivision: payload.subdivision,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `appointments/${id}`);
        }
      }
    },
    [isCloudAdmin],
  );

  const updateAppointmentStatus = useCallback(
    async (id: string, status: AppointmentStatus) => {
      const target = appointments.find((a) => a.id === id);
      if (target && target.status === status) return;
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      if (isCloudAdmin) {
        try {
          const { db, doc, updateDoc } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'appointments', sanitizeDocId(id)), { status });
        } catch {
          // local seed doc
        }
      }
    },
    [appointments, isCloudAdmin],
  );

  const addDeal = useCallback(
    async (payload: Omit<Deal, 'id' | 'updatedLabel'>) => {
      const id = sanitizeDocId(`deal-${Date.now()}`);
      const next: Deal = { id, ...payload, updatedLabel: 'Vừa tạo' };
      setDeals((prev) => [next, ...prev]);
      if (isCloudAdmin) {
        try {
          const { db, doc, setDoc, serverTimestamp } = await loadWorkspaceDb();
          await setDoc(doc(db, 'deals', id), {
            unitCode: payload.unitCode.toUpperCase(),
            customerName: payload.customerName,
            stage: payload.stage,
            valueLabel: payload.valueLabel,
            staffName: payload.staffName,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `deals/${id}`);
        }
      }
    },
    [isCloudAdmin],
  );

  const updateDealStage = useCallback(
    async (id: string, stage: DealStage) => {
      const target = deals.find((d) => d.id === id);
      if (target && target.stage === stage) return;
      setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, stage, updatedLabel: 'Vừa cập nhật' } : d)));
      if (isCloudAdmin) {
        try {
          const { db, doc, updateDoc, serverTimestamp } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'deals', sanitizeDocId(id)), {
            stage,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // local seed doc
        }
      }
    },
    [deals, isCloudAdmin],
  );

  const updateSiteConfig = useCallback(
    async (next: SiteConfig) => {
      if (isSiteConfigEqual(siteConfig, next)) return;
      setSiteConfig(next);
      if (isCloudAdmin) {
        try {
          const { db, doc, setDoc, serverTimestamp } = await loadWorkspaceDb();
          await setDoc(doc(db, 'siteConfig', 'main'), {
            domain: next.domain.trim().slice(0, 120),
            seoTitle: next.seoTitle.trim().slice(0, 140),
            hotline: next.hotline.trim().slice(0, 40),
            defaultAssignee: next.defaultAssignee.trim().slice(0, 80),
            accentTheme: next.accentTheme,
            sectionOrder: next.sectionOrder.slice(0, 12),
            hiddenSections: next.hiddenSections.slice(0, 12),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'siteConfig/main');
        }
      }
    },
    [isCloudAdmin, siteConfig],
  );

  const toggleNewsPublished = useCallback(
    async (id: string) => {
      let nextPublished = true;
      setNews((prev) =>
        prev.map((n) => {
          if (n.id === id) {
            nextPublished = !n.published;
            return { ...n, published: nextPublished };
          }
          return n;
        }),
      );
      if (isCloudAdmin) {
        try {
          const { db, doc, updateDoc } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'news', sanitizeDocId(id)), { published: nextPublished });
        } catch {
          // local seed doc
        }
      }
    },
    [isCloudAdmin],
  );

  const addNewsArticle = useCallback(
    async (payload: Omit<NewsArticle, 'id'>) => {
      const id = sanitizeDocId(`news-${Date.now()}`);
      const next: NewsArticle = { id, ...payload };
      setNews((prev) => [next, ...prev]);
      if (isCloudAdmin) {
        try {
          const { db, doc, setDoc, serverTimestamp } = await loadWorkspaceDb();
          await setDoc(doc(db, 'news', id), {
            ...payload,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `news/${id}`);
        }
      }
    },
    [isCloudAdmin],
  );

  const updateNewsArticle = useCallback(
    async (
      id: string,
      patch: Partial<Pick<NewsArticle, 'title' | 'summary' | 'category' | 'published'>>,
    ) => {
      setNews((prev) =>
        prev.map((n) =>
          n.id === id
            ? {
                ...n,
                ...patch,
                title: patch.title !== undefined ? patch.title.trim().slice(0, 160) : n.title,
                summary: patch.summary !== undefined ? patch.summary.trim().slice(0, 500) : n.summary,
              }
            : n,
        ),
      );
      if (isCloudAdmin) {
        try {
          const { db, doc, updateDoc } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'news', sanitizeDocId(id)), patch);
        } catch {
          // local seed doc
        }
      }
    },
    [isCloudAdmin],
  );

  const seedDemoToCloud = useCallback(async () => {
    if (!isCloudAdmin) {
      return 'Vui lòng đăng nhập bằng tài khoản Google quản trị để đồng bộ dữ liệu lên Cloud.';
    }
    try {
      const { db, doc, serverTimestamp, writeBatch } = await loadWorkspaceDb();
      const batch = writeBatch(db);
      for (const u of units.slice(0, 10)) {
        batch.set(doc(db, 'units', sanitizeDocId(u.id)), {
          code: u.code,
          type: u.type,
          lotSpec: u.lotSpec,
          subdivision: u.subdivision,
          price: u.price,
          status: u.status,
          viewType: u.viewType,
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'siteConfig', 'main'), {
        domain: siteConfig.domain,
        seoTitle: siteConfig.seoTitle,
        hotline: siteConfig.hotline,
        defaultAssignee: siteConfig.defaultAssignee,
        accentTheme: siteConfig.accentTheme,
        sectionOrder: siteConfig.sectionOrder,
        hiddenSections: siteConfig.hiddenSections,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return 'Đã đồng bộ bảng hàng và cấu hình Web dự án lên Firebase Firestore thành công.';
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch/seed');
    }
  }, [isCloudAdmin, units, siteConfig]);

  const addTask = useCallback((payload: Omit<StaffTask, 'id'>) => {
    setTasks((prev) => [{ id: `task-${Date.now()}`, ...payload }, ...prev]);
  }, []);

  const updateTaskStatus = useCallback((id: string, status: TaskStatus) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  }, []);

  const sendChatMessage = useCallback(
    (peerId: string, content: string) => {
      const clean = content.trim();
      if (!clean) return;
      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes(),
      ).padStart(2, '0')}`;
      setChatMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          peerId,
          senderName: currentProfile?.displayName || user?.displayName || 'Quản lý dự án',
          isMine: true,
          content: clean,
          timeLabel,
        },
      ]);
    },
    [currentProfile?.displayName, user?.displayName],
  );

  const addListing = useCallback(
    async (payload: ListingMutationPayload): Promise<PropertyListing> => {
      const role: UserRole = activeRole === 'partner' ? 'partner' : 'admin';
      const authorUid =
        currentProfile?.uid || (role === 'partner' ? 'partner-demo-1' : 'admin-demo');
      const authorName =
        currentProfile?.displayName ||
        user?.displayName ||
        (role === 'partner' ? 'Đối tác mẫu 1' : 'Quản lý dự án');
      const agencyName =
        currentProfile?.agencyName ||
        (role === 'partner' ? 'Đại lý F1 mẫu' : 'Vinhomes Mỹ Lâm · Phòng kinh doanh');
      const approvalStatus = resolveListingApprovalOnSave(role);
      const id = sanitizeDocId(`lst-${Date.now()}`);

      const next: PropertyListing = {
        id,
        category: payload.category,
        projectName: payload.projectName.trim().slice(0, 120) || 'Vinhomes Mỹ Lâm',
        subdivision: payload.subdivision,
        unitCode: payload.unitCode.trim().toUpperCase().slice(0, 24),
        title: payload.title.trim().slice(0, 160),
        description: payload.description.trim().slice(0, 1000),
        priceLabel: payload.priceLabel.trim().slice(0, 60),
        areaLabel: payload.areaLabel.trim().slice(0, 80) || '162 m²',
        bedrooms: Math.max(1, Math.min(12, Math.round(payload.bedrooms || 4))),
        authorUid,
        authorName,
        authorRole: role,
        agencyName,
        isMine: role === 'admin',
        approvalStatus,
        reviewNote: '',
        reviewedBy: role === 'admin' ? authorName : '',
        createdLabel: 'Vừa đăng',
        imageSrc: payload.imageSrc || '',
      };

      setListings((prev) => [next, ...prev]);

      if (role === 'partner') {
        setNotifications((prev) => [
          {
            id: `noti-lst-${Date.now()}`,
            title: `Bài đăng mới chờ duyệt: ${next.unitCode} · ${agencyName}`,
            description: `${authorName} vừa gửi bài "${next.title}" cần Quản trị viên phê duyệt.`,
            category: 'Giao dịch',
            timeLabel: 'Vừa xong',
            read: false,
            targetTab: 'listings',
          },
          ...prev,
        ]);
      }

      if (
        user &&
        user.emailVerified &&
        !currentProfile?.isDemo &&
        (isCloudAdmin || currentProfile?.role === 'partner')
      ) {
        try {
          const { db, doc, setDoc, serverTimestamp } = await loadWorkspaceDb();
          await setDoc(doc(db, 'listings', id), {
            category: next.category,
            projectName: next.projectName,
            subdivision: next.subdivision,
            unitCode: next.unitCode,
            title: next.title,
            description: next.description,
            priceLabel: next.priceLabel,
            areaLabel: next.areaLabel,
            bedrooms: next.bedrooms,
            authorUid: user.uid,
            authorName: next.authorName,
            authorRole: isCloudAdmin ? 'admin' : 'partner',
            agencyName: next.agencyName,
            approvalStatus: isCloudAdmin ? next.approvalStatus : 'Chờ duyệt',
            reviewNote: '',
            reviewedBy: isCloudAdmin ? next.authorName : '',
            imageSrc: next.imageSrc ?? '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `listings/${id}`);
        }
      }

      return next;
    },
    [activeRole, currentProfile, isCloudAdmin, user],
  );

  const updateListing = useCallback(
    async (id: string, payload: ListingMutationPayload) => {
      const target = listings.find((item) => item.id === id);
      if (!target) return;

      const actorUid = currentProfile?.uid || user?.uid || (activeRole === 'partner' ? 'partner-demo-1' : 'admin-demo');
      if (!canEditListing(activeRole, actorUid, target)) return;

      const isAdminActor = activeRole === 'admin';
      const nextStatus: ListingApprovalStatus = isAdminActor
        ? target.approvalStatus === 'Từ chối'
          ? 'Đã duyệt'
          : target.approvalStatus
        : resolveListingApprovalOnSave(activeRole);
      const cleanUnit = payload.unitCode.trim().toUpperCase().slice(0, 24);
      const cleanTitle = payload.title.trim().slice(0, 160);
      const cleanDesc = payload.description.trim().slice(0, 1000);
      const cleanPrice = payload.priceLabel.trim().slice(0, 60);
      const cleanArea = payload.areaLabel.trim().slice(0, 80) || target.areaLabel;
      const cleanBeds = Math.max(1, Math.min(12, Math.round(payload.bedrooms || target.bedrooms)));
      const cleanProject = payload.projectName.trim().slice(0, 120) || target.projectName;

      setListings((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                category: payload.category,
                projectName: cleanProject,
                subdivision: payload.subdivision,
                unitCode: cleanUnit,
                title: cleanTitle,
                description: cleanDesc,
                priceLabel: cleanPrice,
                areaLabel: cleanArea,
                bedrooms: cleanBeds,
                imageSrc: payload.imageSrc ?? item.imageSrc,
                approvalStatus: nextStatus,
                reviewNote: isAdminActor ? item.reviewNote : '',
                reviewedBy: isAdminActor
                  ? currentProfile?.displayName || user?.displayName || 'Quản lý dự án'
                  : '',
                updatedLabel: isAdminActor ? 'Admin vừa chỉnh sửa' : 'Vừa chỉnh sửa · chờ duyệt lại',
              }
            : item,
        ),
      );

      if (!isAdminActor) {
        const partnerName = currentProfile?.displayName || 'Đối tác';
        const agency = currentProfile?.agencyName || target.agencyName || 'Đại lý phân phối';
        setNotifications((prev) => [
          {
            id: `noti-edit-${Date.now()}`,
            title: `Bài viết chỉnh sửa chờ duyệt lại: ${cleanUnit} · ${agency}`,
            description: `${partnerName} vừa cập nhật bài "${cleanTitle}". Cần Admin kiểm duyệt lại trước khi hiển thị.`,
            category: 'Giao dịch',
            timeLabel: 'Vừa xong',
            read: false,
            targetTab: 'listings',
          },
          ...prev,
        ]);
      }

      if (
        user &&
        user.emailVerified &&
        !currentProfile?.isDemo &&
        (isCloudAdmin || (currentProfile?.role === 'partner' && target.authorUid === user.uid))
      ) {
        try {
          const { db, doc, updateDoc, serverTimestamp } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'listings', sanitizeDocId(id)), {
            category: payload.category,
            projectName: cleanProject,
            subdivision: payload.subdivision,
            unitCode: cleanUnit,
            title: cleanTitle,
            description: cleanDesc,
            priceLabel: cleanPrice,
            areaLabel: cleanArea,
            bedrooms: cleanBeds,
            agencyName: target.agencyName,
            approvalStatus: isCloudAdmin ? nextStatus : 'Chờ duyệt',
            reviewNote: isCloudAdmin ? target.reviewNote ?? '' : '',
            reviewedBy: isCloudAdmin ? currentProfile?.displayName || user.displayName || 'Quản lý' : '',
            imageSrc: payload.imageSrc ?? target.imageSrc ?? '',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Local seed listing not yet stored in Cloud
        }
      }
    },
    [activeRole, currentProfile, isCloudAdmin, listings, user],
  );

  const moderateListing = useCallback(
    async (id: string, decision: 'Đã duyệt' | 'Từ chối', reviewNote = '') => {
      if (!canModerateListing(activeRole)) return;
      const reviewer = currentProfile?.displayName || user?.displayName || 'Quản lý dự án';
      const cleanNote = reviewNote.trim().slice(0, 300);

      setListings((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                approvalStatus: decision,
                reviewNote: cleanNote,
                reviewedBy: reviewer,
                updatedLabel: decision === 'Đã duyệt' ? 'Admin vừa duyệt' : 'Admin từ chối',
              }
            : item,
        ),
      );

      if (isCloudAdmin) {
        try {
          const { db, doc, updateDoc, serverTimestamp } = await loadWorkspaceDb();
          await updateDoc(doc(db, 'listings', sanitizeDocId(id)), {
            approvalStatus: decision,
            reviewNote: cleanNote,
            reviewedBy: reviewer,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Local seed listing
        }
      }
    },
    [activeRole, currentProfile?.displayName, isCloudAdmin, user?.displayName],
  );

  const deleteListing = useCallback(
    async (id: string) => {
      const target = listings.find((item) => item.id === id);
      if (!target) return;
      const actorUid = currentProfile?.uid || user?.uid || (activeRole === 'partner' ? 'partner-demo-1' : 'admin-demo');
      if (!canEditListing(activeRole, actorUid, target)) return;

      setListings((prev) => prev.filter((item) => item.id !== id));
      if (
        user &&
        user.emailVerified &&
        !currentProfile?.isDemo &&
        (isCloudAdmin || target.authorUid === user.uid)
      ) {
        try {
          const { db, doc, deleteDoc } = await loadWorkspaceDb();
          await deleteDoc(doc(db, 'listings', sanitizeDocId(id)));
        } catch {
          // Local seed listing
        }
      }
    },
    [activeRole, currentProfile, isCloudAdmin, listings, user],
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value: SpringTownContextValue = useMemo(
    () => ({
      view,
      adminTab,
      customerTab,
      partnerTab,
      navigate,
      setAdminTab,
      setCustomerTab,
      setPartnerTab,
      user,
      authReady,
      currentProfile,
      activeRole,
      isCloudAdmin,
      isDemoAdmin,
      demoModeEnabled,
      authError,
      authNotice,
      signInWithGoogle,
      signInWithGoogleForRole,
      enterDemoRole,
      enterDemoAdmin,
      logout,
      logoutAdmin: logout,
      units,
      leads,
      appointments,
      deals,
      news,
      staff: SEED_STAFF,
      accounts,
      customerFavorites,
      partnerReferrals,
      siteConfig,
      selectedInterestPrefill,
      setSelectedInterestPrefill,
      submitPublicLead,
      toggleFavoriteUnit,
      bookCustomerVisit,
      submitPartnerReferral,
      updatePartnerReferralStatus,
      approvePartnerAccount,
      updateAccountRole,
      updateUnitStatus,
      updateUnitPrice,
      addUnit,
      updateLead,
      addLeadNote,
      addAppointment,
      updateAppointmentStatus,
      addDeal,
      updateDealStage,
      updateSiteConfig,
      toggleNewsPublished,
      addNewsArticle,
      updateNewsArticle,
      seedDemoToCloud,
      tasks,
      addTask,
      updateTaskStatus,
      chatMessages,
      sendChatMessage,
      listings,
      addListing,
      updateListing,
      moderateListing,
      deleteListing,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      workspaceTheme,
      setWorkspaceTheme,
      pagination,
      loadMoreCollection,
      loadLeadNotes,
      loadingLeadNotesId,
    }),
    [
      view,
      adminTab,
      customerTab,
      partnerTab,
      navigate,
      setAdminTab,
      setPartnerTab,
      user,
      authReady,
      currentProfile,
      activeRole,
      isCloudAdmin,
      isDemoAdmin,
      demoModeEnabled,
      authError,
      authNotice,
      signInWithGoogle,
      signInWithGoogleForRole,
      enterDemoRole,
      enterDemoAdmin,
      logout,
      units,
      leads,
      appointments,
      deals,
      news,
      accounts,
      customerFavorites,
      partnerReferrals,
      siteConfig,
      selectedInterestPrefill,
      submitPublicLead,
      toggleFavoriteUnit,
      bookCustomerVisit,
      submitPartnerReferral,
      updatePartnerReferralStatus,
      approvePartnerAccount,
      updateAccountRole,
      updateUnitStatus,
      updateUnitPrice,
      addUnit,
      updateLead,
      addLeadNote,
      addAppointment,
      updateAppointmentStatus,
      addDeal,
      updateDealStage,
      updateSiteConfig,
      toggleNewsPublished,
      addNewsArticle,
      updateNewsArticle,
      seedDemoToCloud,
      tasks,
      addTask,
      updateTaskStatus,
      chatMessages,
      sendChatMessage,
      listings,
      addListing,
      updateListing,
      moderateListing,
      deleteListing,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      workspaceTheme,
      pagination,
      loadMoreCollection,
      loadLeadNotes,
      loadingLeadNotesId,
    ],
  );

  const videos = useMemo<ProjectVideo[]>(() => {
    const local = demoModeEnabled && !user && view === 'public' ? readDemoVideos() : [];
    const posts = [...local, ...publishedClips].filter((post) => post.published);
    const unique = new Map(posts.map((post) => [post.id, post]));
    return [...Array.from(unique.values(), asProjectVideo), ...projectVideos];
  }, [demoModeEnabled, user, view, publishedClips]);

  const publicSite = useMemo<PublicSiteValue>(() => ({
    siteConfig, news, videos, units, activeRole, navigate, selectedInterestPrefill, setSelectedInterestPrefill, submitPublicLead,
  }), [siteConfig, news, videos, units, activeRole, navigate, selectedInterestPrefill, submitPublicLead]);

  return (
    <SpringTownContext.Provider value={value}>
      <PublicSiteContext.Provider value={publicSite}>{children}</PublicSiteContext.Provider>
    </SpringTownContext.Provider>
  );
}

export function usePublicSite() {
  const ctx = useContext(PublicSiteContext);
  if (!ctx) throw new Error('usePublicSite must be used inside SpringTownProvider');
  return ctx;
}

export function useSpringTown() {
  const ctx = useContext(SpringTownContext);
  if (!ctx) throw new Error('useSpringTown must be used inside SpringTownProvider');
  return ctx;
}
