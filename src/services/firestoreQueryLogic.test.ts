import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FIRESTORE_PAGE_SIZE,
  PARTNER_REFERRAL_STATUS_OPTIONS,
  getRequiredCollectionsForAdminTab,
  hasRecordChanges,
  isMissingIndexError,
  isSiteConfigEqual,
  mergeByKey,
  shouldFetchPublicNews,
  shouldFetchPublicUnits,
  slicePageDocs,
} from './firestoreQueryLogic';
import type { SiteConfig } from '../types/realEstate';

test('slicePageDocs computes hasMore and cursor from limit(pageSize + 1) results', () => {
  const fullPlusOne = Array.from({ length: FIRESTORE_PAGE_SIZE + 1 }, (_, i) => ({ id: `doc-${i}` }));
  const page1 = slicePageDocs(fullPlusOne, FIRESTORE_PAGE_SIZE);
  assert.equal(page1.items.length, FIRESTORE_PAGE_SIZE);
  assert.equal(page1.hasMore, true);
  assert.equal(page1.lastItem?.id, `doc-${FIRESTORE_PAGE_SIZE - 1}`);

  const exactPage = Array.from({ length: FIRESTORE_PAGE_SIZE }, (_, i) => ({ id: `doc-${i}` }));
  const page2 = slicePageDocs(exactPage, FIRESTORE_PAGE_SIZE);
  assert.equal(page2.items.length, FIRESTORE_PAGE_SIZE);
  assert.equal(page2.hasMore, false);
  assert.equal(page2.lastItem?.id, `doc-${FIRESTORE_PAGE_SIZE - 1}`);

  const emptyPage = slicePageDocs([], FIRESTORE_PAGE_SIZE);
  assert.equal(emptyPage.items.length, 0);
  assert.equal(emptyPage.hasMore, false);
  assert.equal(emptyPage.lastItem, null);
});

test('mergeByKey preserves primary precedence and deduplicates paginated rows', () => {
  const live = [
    { id: '1', label: 'live-1' },
    { id: '2', label: 'live-2' },
  ];
  const cached = [
    { id: '2', label: 'stale-2' },
    { id: '3', label: 'page2-3' },
  ];
  const merged = mergeByKey(live, cached, (x) => x.id);
  assert.deepEqual(merged, [
    { id: '1', label: 'live-1' },
    { id: '2', label: 'live-2' },
    { id: '3', label: 'page2-3' },
  ]);
});

test('public read gates skip hidden units/news on public pages and load when visible or in portals', () => {
  assert.equal(shouldFetchPublicUnits(['products', 'news'], 'public'), false);
  assert.equal(shouldFetchPublicNews(['products', 'news'], 'public'), false);
  assert.equal(shouldFetchPublicUnits(['news'], 'public'), true);
  assert.equal(shouldFetchPublicNews(['products'], 'public'), true);
  assert.equal(shouldFetchPublicUnits(['products', 'news'], 'customer'), true);
  assert.equal(shouldFetchPublicUnits(['products', 'news'], 'partner'), true);
  assert.equal(shouldFetchPublicNews(['products', 'news'], 'customer'), false);
  assert.equal(shouldFetchPublicNews(['products', 'news'], 'admin'), true);
});

test('admin tab collection selector loads only collections required by the active tab', () => {
  assert.deepEqual(getRequiredCollectionsForAdminTab('customers'), []);
  assert.deepEqual(getRequiredCollectionsForAdminTab('inventory'), []);
  assert.deepEqual(getRequiredCollectionsForAdminTab('web'), []);
  assert.deepEqual(getRequiredCollectionsForAdminTab('staff'), ['users', 'partnerReferrals']);
  assert.deepEqual(getRequiredCollectionsForAdminTab('listings'), ['listings']);
  assert.deepEqual(getRequiredCollectionsForAdminTab('appointments'), ['appointments']);
  assert.deepEqual(getRequiredCollectionsForAdminTab('deals'), ['deals']);
});

test('no-op write guards detect unchanged patches and identical SiteConfig', () => {
  const unit = { status: 'Còn hàng', price: '—' };
  assert.equal(hasRecordChanges(unit, { status: 'Còn hàng' }), false);
  assert.equal(hasRecordChanges(unit, { status: 'Đang giữ chỗ' }), true);
  assert.equal(hasRecordChanges(undefined, { status: 'Còn hàng' }), true);

  const cfgA: SiteConfig = {
    domain: '',
    seoTitle: 'Vinhomes Mỹ Lâm',
    hotline: '0900 000 678',
    defaultAssignee: 'Chưa giao',
    accentTheme: 'jade',
    sectionOrder: ['hero', 'overview'],
    hiddenSections: ['products', 'news'],
  };
  assert.equal(isSiteConfigEqual(cfgA, { ...cfgA, sectionOrder: ['hero', 'overview'], hiddenSections: ['products', 'news'] }), true);
  assert.equal(isSiteConfigEqual(cfgA, { ...cfgA, domain: 'vinhomesmylam.vn' }), false);
  assert.equal(isSiteConfigEqual(cfgA, { ...cfgA, hiddenSections: ['news'] }), false);
});

test('isMissingIndexError identifies Firestore composite index preconditions', () => {
  assert.equal(isMissingIndexError({ code: 'failed-precondition', message: 'The query requires an index.' }), true);
  assert.equal(isMissingIndexError(new Error('The query requires an index. You can create it here...')), true);
  assert.equal(isMissingIndexError({ code: 'permission-denied', message: 'Missing or insufficient permissions.' }), false);
  assert.equal(isMissingIndexError(null), false);
});

test('partner referral status options match Firestore schema enum verbatim', () => {
  assert.deepEqual(PARTNER_REFERRAL_STATUS_OPTIONS, [
    'Mới gửi',
    'Đã xác nhận',
    'Đang chăm sóc',
    'Đã đặt cọc',
    'Đã chốt',
  ]);
});
