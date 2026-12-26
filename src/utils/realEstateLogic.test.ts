import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePartnerStats,
  canAccessView,
  canEditListing,
  canModerateListing,
  computeDashboardStats,
  computeSalesLeaderboard,
  filterLeads,
  filterListings,
  filterUnits,
  getRoleLabel,
  getVisibleOrderedSections,
  reorderSection,
  resolveListingApprovalOnSave,
  resolvePortalViewForRole,
  sanitizeDocId,
  scoreLeadsForCallPriority,
  toggleSectionVisibility,
  validateCustomerVisitInput,
  validateLeadInput,
  validateListingInput,
  validateNoteContent,
  validatePartnerReferralInput,
  validateTaskInput,
  validateUnitInput,
} from './realEstateLogic';
import {
  evaluateLeadFormSpam,
  getIdleLogoutMinutes,
  isDemoModeEnabled,
  shouldBlockDevtools,
  shouldBlockScreenshot,
} from './clientSecurity';
import {
  DEFAULT_SITE_CONFIG,
  SEED_APPOINTMENTS,
  SEED_DEALS,
  SEED_LEADS,
  SEED_LISTINGS,
  SEED_PARTNER_REFERRALS,
  SEED_STAFF,
  SEED_UNITS,
} from '../data/projectData';

test('validateLeadInput rejects empty or malformed phone numbers and accepts valid Vietnamese input', () => {
  const invalid = validateLeadInput({ fullName: 'A', phone: '1234', interest: '' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.interest);

  const valid = validateLeadInput({
    fullName: 'Nguyễn Minh Anh',
    phone: '0912 345 678',
    interest: 'Phân khu A · Biệt thự ven hồ',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('validateUnitInput enforces uppercase alphanumeric unit codes matching Firestore rules', () => {
  assert.equal(
    validateUnitInput({ code: 'bad code!', lotSpec: 'Lô 9x18', price: '—', viewType: 'View hồ' }).valid,
    false,
  );
  assert.equal(
    validateUnitInput({ code: 'A-024', lotSpec: 'Lô 9x18 · 3 tầng', price: '—', viewType: 'View hồ' }).valid,
    true,
  );
});

test('validateNoteContent guards empty and >500-char notes', () => {
  assert.equal(validateNoteContent('   ').valid, false);
  assert.equal(validateNoteContent('a'.repeat(501)).valid, false);
  assert.equal(validateNoteContent('Gọi lần 2 — khách xác nhận tham quan Thứ 7.').valid, true);
});

test('sanitizeDocId strips invalid Firestore path characters', () => {
  assert.equal(sanitizeDocId('A-012 / test'), 'A-012---test');
  assert.match(sanitizeDocId('../../evil$id'), /^[a-zA-Z0-9_-]+$/);
});

test('filterUnits filters accurately by subdivision, type, status, and keyword', () => {
  const zoneC = filterUnits(SEED_UNITS, { subdivision: 'C' });
  assert.equal(zoneC.length, 2);
  assert.ok(zoneC.every((u) => u.subdivision === 'C'));

  const availableZoneC = filterUnits(SEED_UNITS, { subdivision: 'C', status: 'Còn hàng' });
  assert.equal(availableZoneC.length, 1);
  assert.equal(availableZoneC[0].code, 'C-002');

  const searchVip = filterUnits(SEED_UNITS, { query: 'dinh thự' });
  assert.equal(searchVip.length, 1);
  assert.equal(searchVip[0].code, 'C-002');
});

test('filterLeads filters by status and search text', () => {
  const newLeads = filterLeads(SEED_LEADS, { status: 'Khách mới' });
  assert.equal(newLeads.length, 2);

  const golfLeads = filterLeads(SEED_LEADS, { query: 'golf' });
  assert.equal(golfLeads.length, 1);
  assert.equal(golfLeads[0].fullName, 'Khách mẫu 5');
});

test('computeDashboardStats summarizes inventory, leads, appointments, and deals', () => {
  const stats = computeDashboardStats(SEED_LEADS, SEED_UNITS, SEED_APPOINTMENTS, SEED_DEALS);
  assert.equal(stats.totalLeads, 6);
  assert.equal(stats.newLeadsCount, 2);
  assert.equal(stats.availableUnitsCount, 4);
  assert.equal(stats.reservedUnitsCount, 2);
  assert.equal(stats.depositedUnitsCount, 1);
  assert.equal(stats.soldUnitsCount, 1);
  assert.equal(stats.todayAppointmentsCount, 4);
  assert.equal(stats.monthlyDealsCount, 4);
});

test('section reorder and visibility helpers update Web dự án config cleanly', () => {
  const visibleDefault = getVisibleOrderedSections(DEFAULT_SITE_CONFIG);
  assert.equal(visibleDefault.includes('news'), false);

  const withNews = toggleSectionVisibility(DEFAULT_SITE_CONFIG.hiddenSections, 'news');
  assert.equal(withNews.includes('news'), false);

  const reordered = reorderSection(DEFAULT_SITE_CONFIG.sectionOrder, 5, 3);
  assert.equal(reordered[3], 'subdivisions');
  assert.equal(reordered.length, DEFAULT_SITE_CONFIG.sectionOrder.length);
});

test('3-role RBAC routing and access guards enforce strict role boundaries', () => {
  assert.equal(resolvePortalViewForRole('admin'), 'admin');
  assert.equal(resolvePortalViewForRole('customer'), 'customer');
  assert.equal(resolvePortalViewForRole('partner'), 'partner');

  assert.equal(getRoleLabel('admin'), 'Quản trị viên');
  assert.equal(getRoleLabel('customer'), 'Khách hàng');
  assert.equal(getRoleLabel('partner'), 'Đối tác');

  assert.equal(canAccessView(null, 'public'), true);
  assert.equal(canAccessView(null, 'admin'), false);
  assert.equal(canAccessView('customer', 'customer'), true);
  assert.equal(canAccessView('customer', 'admin'), false);
  assert.equal(canAccessView('customer', 'partner'), false);
  assert.equal(canAccessView('partner', 'partner'), true);
  assert.equal(canAccessView('partner', 'admin'), false);
  assert.equal(canAccessView('admin', 'admin'), true);
});

test('validatePartnerReferralInput and validateCustomerVisitInput enforce clean bounds', () => {
  const badReferral = validatePartnerReferralInput({
    customerName: 'A',
    customerPhone: '123',
    unitCode: 'bad code!',
    interest: '',
  });
  assert.equal(badReferral.valid, false);
  assert.ok(badReferral.errors.customerName);
  assert.ok(badReferral.errors.customerPhone);
  assert.ok(badReferral.errors.unitCode);
  assert.ok(badReferral.errors.interest);

  const okReferral = validatePartnerReferralInput({
    customerName: 'Trần Quốc Bảo',
    customerPhone: '0988 776 655',
    unitCode: 'A-012',
    interest: 'Phân khu A · Biệt thự ven hồ',
  });
  assert.equal(okReferral.valid, true);

  assert.equal(validateCustomerVisitInput({ time: '', detail: '' }).valid, false);
  assert.equal(
    validateCustomerVisitInput({ time: '09:30 Thứ 7', detail: 'Tham quan nhà mẫu Phân khu A' }).valid,
    true,
  );
});

test('calculatePartnerStats summarizes referral pipeline accurately', () => {
  const stats = calculatePartnerStats(SEED_PARTNER_REFERRALS);
  assert.equal(stats.totalReferrals, 3);
  assert.equal(stats.activeCareCount, 1);
  assert.equal(stats.depositedCount, 1);
  assert.equal(stats.closedDealsCount, 1);
});

test('computeSalesLeaderboard calculates Booking/Deposit/HDMB points and sorts descending', () => {
  const board = computeSalesLeaderboard(SEED_DEALS, SEED_STAFF);
  assert.ok(board.length >= 3);
  for (let i = 1; i < board.length; i += 1) {
    assert.ok(board[i - 1].points >= board[i].points);
  }
  const totalPoints = board.reduce((sum, e) => sum + e.points, 0);
  const expected = SEED_DEALS.reduce(
    (sum, d) => sum + (d.stage === 'HĐMB' ? 15 : d.stage === 'Đặt cọc' ? 10 : 5),
    0,
  );
  assert.equal(totalPoints, expected);
});

test('scoreLeadsForCallPriority prioritizes unassigned and new leads first', () => {
  const ranked = scoreLeadsForCallPriority(SEED_LEADS);
  assert.ok(ranked.length > 0);
  assert.equal(ranked[0].lead.assignee, 'Chưa giao');
  assert.equal(ranked[0].atRisk, true);
});

test('validateTaskInput, validateListingInput, and filterListings enforce clean rules', () => {
  assert.equal(validateTaskInput({ title: 'a', assignee: '' }).valid, false);
  assert.equal(
    validateTaskInput({ title: 'Gọi khách A-012', assignee: 'Nhân viên 1' }).valid,
    true,
  );

  assert.equal(
    validateListingInput({ title: 'ngắn', unitCode: 'bad code!', priceLabel: '' }).valid,
    false,
  );
  assert.equal(
    validateListingInput({
      title: 'Biệt thự song lập ven hồ A-012',
      unitCode: 'A-012',
      priceLabel: 'Liên hệ',
    }).valid,
    true,
  );

  const transferMine = filterListings(SEED_LISTINGS, {
    category: 'Chuyển nhượng',
    onlyMine: true,
    subdivision: 'Tất cả',
    bedrooms: 'Tất cả',
    ownerUid: 'admin-demo',
  });
  assert.equal(transferMine.length, 1);
  assert.equal(transferMine[0].unitCode, 'A-012');

  const pendingOnly = filterListings(SEED_LISTINGS, {
    category: 'Tất cả',
    onlyMine: false,
    subdivision: 'Tất cả',
    bedrooms: 'Tất cả',
    approvalStatus: 'Chờ duyệt',
  });
  assert.equal(pendingOnly.length, 1);
  assert.equal(pendingOnly[0].unitCode, 'C-077');
});

test('listing approval workflow enforces Admin moderation and Partner re-approval on create/edit', () => {
  // Admin publishes directly by default; Partner/Agent is always forced into Chờ duyệt
  assert.equal(resolveListingApprovalOnSave('admin'), 'Đã duyệt');
  assert.equal(resolveListingApprovalOnSave('partner'), 'Chờ duyệt');
  assert.equal(resolveListingApprovalOnSave('partner', 'Đã duyệt'), 'Chờ duyệt');
  assert.equal(resolveListingApprovalOnSave('customer', 'Đã duyệt'), 'Chờ duyệt');

  const adminListing = SEED_LISTINGS.find((l) => l.authorUid === 'admin-demo')!;
  const partnerListing = SEED_LISTINGS.find((l) => l.authorUid === 'partner-demo-1')!;

  // Admin can edit & moderate any old or new listing
  assert.equal(canEditListing('admin', 'admin-demo', adminListing), true);
  assert.equal(canEditListing('admin', 'admin-demo', partnerListing), true);
  assert.equal(canModerateListing('admin'), true);

  // Partner can edit their own old/new listings, cannot edit Admin's, and cannot moderate
  assert.equal(canEditListing('partner', 'partner-demo-1', partnerListing), true);
  assert.equal(canEditListing('partner', 'partner-demo-1', adminListing), false);
  assert.equal(canModerateListing('partner'), false);

  // Customers cannot edit or moderate
  assert.equal(canEditListing('customer', 'customer-demo-1', partnerListing), false);
  assert.equal(canModerateListing('customer'), false);
});

test('clientSecurity enforces production demo gate, idle logout bounds, and lead anti-spam rules', () => {
  // Demo mode: enabled in dev, disabled in prod unless VITE_DEMO_MODE=1
  assert.equal(isDemoModeEnabled({ DEV: true, PROD: false }), true);
  assert.equal(isDemoModeEnabled({ DEV: false, PROD: true }), false);
  assert.equal(isDemoModeEnabled({ DEV: false, PROD: true, VITE_DEMO_MODE: '1' }), true);

  // Idle logout defaults to 30m, minimum 5m
  assert.equal(getIdleLogoutMinutes({}), 30);
  assert.equal(getIdleLogoutMinutes({ VITE_IDLE_LOGOUT_MINUTES: '2' }), 5);
  assert.equal(getIdleLogoutMinutes({ VITE_IDLE_LOGOUT_MINUTES: '45' }), 45);

  // DevTools & Screenshot guards only enabled on internal views in prod unless explicitly disabled (=0)
  assert.equal(shouldBlockDevtools({ PROD: false }), false);
  assert.equal(shouldBlockDevtools({ PROD: true }), true);
  assert.equal(shouldBlockDevtools({ PROD: true }, false), false);
  assert.equal(shouldBlockDevtools({ PROD: true, VITE_BLOCK_DEVTOOLS: '0' }), false);

  assert.equal(shouldBlockScreenshot({ PROD: false }), false);
  assert.equal(shouldBlockScreenshot({ PROD: true }), true);
  assert.equal(shouldBlockScreenshot({ PROD: true }, false), false);
  assert.equal(shouldBlockScreenshot({ PROD: true, VITE_BLOCK_SCREENSHOT: '0' }), false);

  // Lead anti-spam: honeypot silent drop, <3s rejection, 3/10min limit, valid pass
  const base = 1_700_000_000_000;
  const bot = evaluateLeadFormSpam({
    honeypot: 'http://spam.example',
    mountedAtMs: base,
    submittedAtMs: base + 10_000,
    recentTimestamps: [],
  });
  assert.equal(bot.allowed, false);
  assert.equal(bot.silentDrop, true);

  const tooFast = evaluateLeadFormSpam({
    honeypot: '',
    mountedAtMs: base,
    submittedAtMs: base + 1500,
    recentTimestamps: [],
  });
  assert.equal(tooFast.allowed, false);
  assert.equal(tooFast.silentDrop, false);

  const rateLimited = evaluateLeadFormSpam({
    honeypot: '',
    mountedAtMs: base,
    submittedAtMs: base + 10_000,
    recentTimestamps: [base - 60_000, base - 30_000, base - 10_000],
  });
  assert.equal(rateLimited.allowed, false);

  const validHuman = evaluateLeadFormSpam({
    honeypot: '',
    mountedAtMs: base,
    submittedAtMs: base + 4000,
    recentTimestamps: [base - 60_000, base - 30_000],
  });
  assert.equal(validHuman.allowed, true);
});

test('46-project catalog enforces exact regional/type counts, accentless search, and project-unit linkage', async () => {
  const {
    PARTNER_PROJECTS,
    filterCatalogProjects,
    getSortedPartnerProjects,
    getUnitsForProject,
    stripVietnameseAccents,
  } = await import('../data/partnerProjects');

  assert.equal(PARTNER_PROJECTS.length, 46);

  const sorted = getSortedPartnerProjects(PARTNER_PROJECTS);
  assert.equal(sorted[0].id, 'vinhomes-my-lam');
  assert.equal(sorted[0].hasInventory, true);

  const south = filterCatalogProjects(PARTNER_PROJECTS, { region: 'Miền Nam' });
  assert.equal(south.length, 17);

  const southHighRise = filterCatalogProjects(PARTNER_PROJECTS, {
    region: 'Miền Nam',
    type: 'Cao tầng',
  });
  assert.equal(southHighRise.length, 11);

  const cleared = filterCatalogProjects(PARTNER_PROJECTS, {});
  assert.equal(cleared.length, 46);

  assert.equal(stripVietnameseAccents('Đà Nẵng · Mỹ Lâm'), 'da nang · my lam');

  const myLamSearch = filterCatalogProjects(PARTNER_PROJECTS, { query: 'my lam' });
  assert.equal(myLamSearch.length, 1);
  assert.equal(myLamSearch[0].id, 'vinhomes-my-lam');

  const oceanParkSearch = filterCatalogProjects(PARTNER_PROJECTS, { query: 'ocean park' });
  assert.equal(oceanParkSearch.length, 10);

  // Project-unit linkage
  assert.equal(getUnitsForProject(SEED_UNITS, 'vinhomes-my-lam').length, SEED_UNITS.length);
  assert.equal(getUnitsForProject(SEED_UNITS, 'vinhomes-ocean-park-2').length, 0);

  // Optional unitCode for general project referrals
  const projectOnlyReferral = validatePartnerReferralInput({
    customerName: 'Khách hàng mẫu 8',
    customerPhone: '0900 000 888',
    unitCode: '',
    interest: 'Dự án Vinhomes Ocean Park 2',
  });
  assert.equal(projectOnlyReferral.valid, true);
  assert.equal(canAccessView(null, 'projects'), true);

  // 14/12/2026 upgrade: Maison Privée included + location & progress helpers work for every project
  const {
    getProjectLocationHighlights,
    getProjectProgressMilestones,
  } = await import('../data/partnerProjects');
  const maison = filterCatalogProjects(PARTNER_PROJECTS, { query: 'maison privee' });
  assert.equal(maison.length, 1);
  assert.equal(maison[0].province, 'TP. Hồ Chí Minh');
  assert.equal(maison[0].type, 'Cao tầng');

  for (const proj of PARTNER_PROJECTS) {
    assert.ok(getProjectLocationHighlights(proj).length >= 2);
    assert.ok(getProjectProgressMilestones(proj).length >= 2);
  }
});

test('Vinhomes Mỹ Lâm 23/12/2026 facts contain verified metrics, 8 amenities, 10 milestones, 13 FAQs, and zero Spring Town mentions', async () => {
  const {
    MY_LAM_AMENITIES,
    MY_LAM_BUYER_CHECKLIST,
    MY_LAM_DISTANCES,
    MY_LAM_FAQS,
    MY_LAM_HEADLINE_STATS,
    MY_LAM_LEGAL_MILESTONES,
    MY_LAM_UNANNOUNCED_ITEMS,
  } = await import('../data/myLamFacts');
  const { HEADLINE_METRICS, SUBDIVISIONS } = await import('../data/projectData');

  assert.equal(HEADLINE_METRICS.length, 4);
  assert.equal(HEADLINE_METRICS[0].value, '540,25 ha');
  assert.equal(HEADLINE_METRICS[1].value, '~109 ha');
  assert.equal(HEADLINE_METRICS[2].value, '~20.000');
  assert.equal(HEADLINE_METRICS[3].value, '2030');

  assert.equal(MY_LAM_HEADLINE_STATS.length, 4);
  assert.equal(SUBDIVISIONS.length, 4);
  assert.equal(SUBDIVISIONS[0].pinAreaLabel, '>140 ha');
  assert.equal(SUBDIVISIONS[1].pinAreaLabel, '>140 ha');
  assert.equal(SUBDIVISIONS[2].pinAreaLabel, '>200 ha');
  assert.equal(SUBDIVISIONS[3].pinAreaLabel, '~52 ha');

  assert.equal(MY_LAM_DISTANCES.length, 3);
  assert.equal(MY_LAM_AMENITIES.length, 8);
  assert.equal(MY_LAM_LEGAL_MILESTONES.length, 10);
  assert.equal(MY_LAM_FAQS.length, 13);
  assert.ok(MY_LAM_UNANNOUNCED_ITEMS.length >= 4);
  assert.ok(MY_LAM_BUYER_CHECKLIST.length >= 4);

  const serialized = JSON.stringify({
    MY_LAM_AMENITIES,
    MY_LAM_FAQS,
    MY_LAM_LEGAL_MILESTONES,
    SUBDIVISIONS,
  });
  assert.equal(/spring\s*town/i.test(serialized), false);
});




test('routing resolves clean paths, legacy hashes, and round-trips buildPathForRoute', async () => {
  const { resolveRouteFromLocation, buildPathForRoute } = await import('../services/routing');

  assert.deepEqual(resolveRouteFromLocation('/', ''), { view: 'public', tab: 'dashboard', partnerTab: 'overview' });
  assert.equal(resolveRouteFromLocation('/', '#tong-quan').view, 'public');
  assert.equal(resolveRouteFromLocation('/du-an/', '').view, 'projects');
  assert.equal(resolveRouteFromLocation('/DANG-NHAP', '').view, 'login');
  assert.equal(resolveRouteFromLocation('/khach-hang', '').view, 'customer');
  assert.equal(resolveRouteFromLocation('/doi-tac/du-an', '').partnerTab, 'projects');
  assert.equal(resolveRouteFromLocation('/quan-tri/khach-hang', '').tab, 'customers');
  assert.equal(resolveRouteFromLocation('/quan-tri/khong-ton-tai', '').tab, 'dashboard');
  assert.equal(resolveRouteFromLocation('/khong-ton-tai', '').view, 'public');

  // Legacy hash URLs keep working (bookmarks shared before clean paths)
  assert.equal(resolveRouteFromLocation('/', '#du-an').view, 'projects');
  assert.equal(resolveRouteFromLocation('/', '#doi-tac-du-an').partnerTab, 'projects');
  assert.equal(resolveRouteFromLocation('/', '#quan-tri-bao-mat').tab, 'security');

  const adminTabs = ['dashboard', 'inventory', 'customers', 'web', 'security', 'ai-assistant', 'listings', 'project', 'tasks'] as const;
  for (const tab of adminTabs) {
    const path = buildPathForRoute('admin', tab);
    assert.equal(resolveRouteFromLocation(path, '').tab, tab, `admin tab ${tab} must round-trip via ${path}`);
  }
  for (const view of ['public', 'projects', 'login', 'customer', 'partner'] as const) {
    assert.equal(resolveRouteFromLocation(buildPathForRoute(view), '').view, view);
  }
  assert.equal(buildPathForRoute('partner', 'dashboard', 'projects'), '/doi-tac/du-an');
});

test('workspace theme resolver handles explicit, auto (18:00–06:00) and system modes', async () => {
  const { resolveWorkspaceDarkMode } = await import('../hooks/useResolvedDarkMode');
  assert.equal(resolveWorkspaceDarkMode('dark', 12, false), true);
  assert.equal(resolveWorkspaceDarkMode('light', 23, true), false);
  assert.equal(resolveWorkspaceDarkMode('system', 12, true), true);
  assert.equal(resolveWorkspaceDarkMode('system', 23, false), false);
  assert.equal(resolveWorkspaceDarkMode('auto', 17, false), false);
  assert.equal(resolveWorkspaceDarkMode('auto', 18, false), true);
  assert.equal(resolveWorkspaceDarkMode('auto', 5, false), true);
  assert.equal(resolveWorkspaceDarkMode('auto', 6, true), false);
});

test('route SEO metadata indexes public views and noindexes internal portals', async () => {
  const { getRouteMetadata } = await import('../services/routing');
  assert.equal(getRouteMetadata('public').robots, 'index, follow');
  assert.equal(getRouteMetadata('public').canonicalPath, '/');
  assert.equal(getRouteMetadata('projects').robots, 'index, follow');
  assert.equal(getRouteMetadata('projects').canonicalPath, '/du-an');
  assert.equal(getRouteMetadata('admin', 'customers').robots, 'noindex, nofollow');
  assert.equal(getRouteMetadata('admin', 'customers').canonicalPath, '/quan-tri/khach-hang');
  assert.equal(getRouteMetadata('partner', 'dashboard', 'projects').robots, 'noindex, nofollow');
  assert.equal(getRouteMetadata('login').robots, 'noindex, nofollow');
});

test('UTM & referrer attribution maps to allowed Firestore LeadSource enum and stays within 160 chars', async () => {
  const {
    parseAttributionFromContext,
    resolveLeadSourceFromAttribution,
    buildInterestWithAttribution,
  } = await import('./attribution');

  const fb = parseAttributionFromContext({
    search: '?utm_source=facebook&utm_medium=cpc&utm_campaign=my_lam_t12&fbclid=abc',
    referrer: '',
    currentHost: 'vinhomesmylam.vn',
  });
  assert.ok(fb);
  assert.equal(resolveLeadSourceFromAttribution(fb), 'Facebook');
  const tagged = buildInterestWithAttribution('Phân khu A', fb);
  assert.ok(tagged.includes('facebook/cpc'));
  assert.ok(tagged.includes('my_lam_t12'));
  assert.ok(tagged.length <= 160);

  const zalo = parseAttributionFromContext({
    search: '?zarsrc=30',
    referrer: 'https://zalo.me/0355279669',
    currentHost: 'vinhomesmylam.vn',
  });
  assert.equal(resolveLeadSourceFromAttribution(zalo), 'Zalo');

  const partner = parseAttributionFromContext({
    search: '?ref=DT-09',
    referrer: '',
    currentHost: 'vinhomesmylam.vn',
  });
  assert.equal(resolveLeadSourceFromAttribution(partner), 'Đối tác');

  const internalRef = parseAttributionFromContext({
    search: '',
    referrer: 'https://vinhomesmylam.vn/du-an',
    currentHost: 'vinhomesmylam.vn',
  });
  assert.equal(internalRef, null);
  assert.equal(resolveLeadSourceFromAttribution(null), 'Web dự án');

  // Strict 160-char cap even with long interest text
  const longInterest = 'A'.repeat(155);
  assert.ok(buildInterestWithAttribution(longInterest, fb, 160).length <= 160);
});

test('financial estimator computes monthly annuity, declining balance, and formats VND', async () => {
  const { calculateFinancialEstimate, formatVndMillion } = await import('./financialEstimate');

  const res = calculateFinancialEstimate({
    propertyPriceBillion: 10,
    equityPercent: 30,
    loanYears: 20,
    annualRatePercent: 8.4,
  });
  assert.equal(res.equityMillion, 3000);
  assert.equal(res.loanMillion, 7000);
  // 7,000M @ 8.4%/yr (0.7%/mo) for 240 months => ~60.3M/mo annuity
  assert.ok(res.monthlyAnnuityMillion > 59 && res.monthlyAnnuityMillion < 62);
  // Declining first month: 7000/240 + 7000*0.007 = 29.17 + 49 = ~78.2M
  assert.ok(res.firstMonthDecliningMillion > 77 && res.firstMonthDecliningMillion < 79.5);

  const zeroRate = calculateFinancialEstimate({
    propertyPriceBillion: 6,
    equityPercent: 50,
    loanYears: 10,
    annualRatePercent: 0,
  });
  assert.equal(zeroRate.loanMillion, 3000);
  assert.equal(zeroRate.monthlyAnnuityMillion, 25);
  assert.equal(zeroRate.totalInterestMillion, 0);

  assert.equal(formatVndMillion(2400), '2,4 tỷ');
  assert.equal(formatVndMillion(48.5), '48,5 triệu');
});

test('financial estimator matches 8B / 30% equity / 20y / 8.5% benchmark (~48.6M annuity, ~63.0M first-month declining)', async () => {
  const { calculateFinancialEstimate } = await import('./financialEstimate');
  const res = calculateFinancialEstimate({
    propertyPriceBillion: 8,
    equityPercent: 30,
    loanYears: 20,
    annualRatePercent: 8.5,
  });
  assert.equal(res.equityMillion, 2400);
  assert.equal(res.loanMillion, 5600);
  // 5,600M @ 8.5%/yr for 240 months: annuity = 48.6M/mo, first-month declining = 5600/240 + 5600*(0.085/12) = 63.0M/mo
  assert.equal(res.monthlyAnnuityMillion, 48.6);
  assert.equal(res.firstMonthDecliningMillion, 63);
});

test('isKnownAppPath: only "/" and real screen paths are pages; anything else is 404', async () => {
  const { isKnownAppPath } = await import('../services/routing');
  for (const ok of ['/', '/index.html', '/du-an', '/du-an/', '/dang-nhap', '/khach-hang', '/doi-tac', '/doi-tac/du-an', '/quan-tri', '/quan-tri/bao-mat']) {
    assert.equal(isKnownAppPath(ok), true, ok);
  }
  for (const bad of ['/trang-khong-ton-tai', '/abc', '/wp-admin', '/du-anxyz', '/assets/khong-co.js']) {
    assert.equal(isKnownAppPath(bad), false, bad);
  }
});

test('filterMyLamFaqs supports accentless search and topic filtering across all 13 FAQs', async () => {
  const { MY_LAM_FAQS } = await import('../data/myLamFacts');
  const { FAQ_TOPICS, filterMyLamFaqs } = await import('./realEstateLogic');

  assert.equal(filterMyLamFaqs(MY_LAM_FAQS, { topic: 'Tất cả', query: '' }).length, 13);

  const golfMatches = filterMyLamFaqs(MY_LAM_FAQS, { query: 'san golf' });
  assert.ok(golfMatches.length >= 2);
  assert.ok(golfMatches.some((f) => f.id === 'faq-9'));

  const infraOnly = filterMyLamFaqs(MY_LAM_FAQS, { topic: 'Hạ tầng' });
  assert.equal(infraOnly.length, 2);
  assert.deepEqual(
    infraOnly.map((f) => f.id),
    ['faq-10', 'faq-11'],
  );

  // Sum of individual topic buckets equals total 13 FAQs
  const topicCounts = FAQ_TOPICS.filter((t) => t !== 'Tất cả').reduce(
    (sum, topic) => sum + filterMyLamFaqs(MY_LAM_FAQS, { topic }).length,
    0,
  );
  assert.equal(topicCounts, MY_LAM_FAQS.length);
});

test('buyer advisor recommender maps goals and equity to appropriate Vinhomes My Lam subdivisions', async () => {
  const { recommendSubdivisionForBuyer, formatAdvisorConsultSummary } = await import(
    './financialEstimate'
  );

  const resortHigh = recommendSubdivisionForBuyer({
    goal: 'nghi-duong',
    propertyPriceBillion: 16,
    equityPercent: 35,
  });
  assert.equal(resortHigh.primaryZone, 'A');

  const resortMid = recommendSubdivisionForBuyer({
    goal: 'nghi-duong',
    propertyPriceBillion: 8,
    equityPercent: 30,
  });
  assert.equal(resortMid.primaryZone, 'B');

  const rentalEntry = recommendSubdivisionForBuyer({
    goal: 'cho-thue',
    propertyPriceBillion: 8,
    equityPercent: 30,
  });
  assert.equal(rentalEntry.primaryZone, 'D');

  const legacyHigh = recommendSubdivisionForBuyer({
    goal: 'tich-san',
    propertyPriceBillion: 15,
    equityPercent: 40,
  });
  assert.equal(legacyHigh.primaryZone, 'C');

  const summary = formatAdvisorConsultSummary({
    goal: 'nghi-duong',
    zone: resortMid.primaryZone,
    priceBillion: 8,
    equityPercent: 30,
    loanYears: 20,
    monthlyAnnuityMillion: 48.6,
  });
  assert.ok(summary.length <= 145);
  assert.equal(
    validateLeadInput({ fullName: 'Nguyễn Minh Anh', phone: '0912345678', interest: summary }).valid,
    true,
  );
});

test('buildIllustrativePaymentSchedule sums strictly to 100% and balances equity/loan totals', async () => {
  const { buildIllustrativePaymentSchedule } = await import('./financialEstimate');

  const schedule = buildIllustrativePaymentSchedule({
    propertyPriceBillion: 12,
    equityPercent: 35,
  });
  assert.equal(schedule.length, 5);
  assert.equal(
    schedule.reduce((acc, s) => acc + s.percent, 0),
    100,
  );
  const totalAmount = schedule.reduce((acc, s) => acc + s.amountMillion, 0);
  const totalEquity = schedule.reduce((acc, s) => acc + s.equityMillion, 0);
  const totalLoan = schedule.reduce((acc, s) => acc + s.loanMillion, 0);

  assert.equal(Math.round(totalAmount), 12000);
  assert.equal(Math.round(totalEquity), 4200);
  assert.equal(Math.round(totalLoan), 7800);
});

test('nighttime photo assets all exist on disk and map cleanly without touching MY_LAM_PHOTOS', async () => {
  const { existsSync } = await import('node:fs');
  const { ALL_NIGHT_ASSET_PATHS, resolveThemedPhoto } = await import('../data/myLamNightPhotos');
  const { MY_LAM_PHOTOS } = await import('../data/myLamPhotos');

  for (const relPath of ALL_NIGHT_ASSET_PATHS) {
    assert.ok(existsSync('.' + relPath), `Missing night asset: ${relPath}`);
  }

  const dayOverview = resolveThemedPhoto(MY_LAM_PHOTOS.overview.src, false);
  assert.equal(dayOverview.src, MY_LAM_PHOTOS.overview.src);
  assert.equal(dayOverview.isDedicatedNight, false);

  const nightOverview = resolveThemedPhoto(MY_LAM_PHOTOS.overview.src, true);
  assert.equal(nightOverview.isDedicatedNight, true);
  assert.match(nightOverview.src, /overview-night-1600\.webp$/);
});


