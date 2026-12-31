import { MY_LAM_HOME_TITLE } from '../data/myLamFacts.ts';
import type { AdminTab, AppView, PartnerTab } from '../types/realEstate';

export interface ResolvedAppRoute {
  view: AppView;
  tab: AdminTab;
  partnerTab: PartnerTab;
}

const ADMIN_TAB_PATHS: Partial<Record<AdminTab, string>> = {
  dashboard: '/quan-tri',
  inventory: '/quan-tri/bang-hang',
  customers: '/quan-tri/khach-hang',
  web: '/quan-tri/web',
  media: '/quan-tri/video',
  security: '/quan-tri/bao-mat',
  'ai-assistant': '/quan-tri/tro-ly-ai',
  listings: '/quan-tri/dang-tin',
  project: '/quan-tri/du-an',
  tasks: '/quan-tri/cong-viec',
};

export function resolveRouteFromLocation(
  pathname = '/',
  hash = '',
): ResolvedAppRoute {
  const cleanHash = (hash || '').trim().toLowerCase();
  const cleanPath = (pathname || '/').trim().toLowerCase().replace(/\/+$/, '') || '/';

  // 1. Backward-compatible hash routes (#du-an, #dang-nhap, #quan-tri, ...)
  if (cleanHash === '#du-an' || cleanHash.startsWith('#du-an/')) {
    return { view: 'projects', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanHash === '#dang-nhap') {
    return { view: 'login', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanHash === '#khach-hang') {
    return { view: 'customer', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanHash === '#doi-tac-du-an') {
    return { view: 'partner', tab: 'dashboard', partnerTab: 'projects' };
  }
  if (cleanHash === '#doi-tac') {
    return { view: 'partner', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanHash === '#quan-tri') {
    return { view: 'admin', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanHash === '#quan-tri-bang-hang') {
    return { view: 'admin', tab: 'inventory', partnerTab: 'overview' };
  }
  if (cleanHash === '#quan-tri-khach-hang') {
    return { view: 'admin', tab: 'customers', partnerTab: 'overview' };
  }
  if (cleanHash === '#quan-tri-web') {
    return { view: 'admin', tab: 'web', partnerTab: 'overview' };
  }
  if (cleanHash === '#quan-tri-bao-mat') {
    return { view: 'admin', tab: 'security', partnerTab: 'overview' };
  }

  // 2. Clean semantic URL paths (/du-an, /dang-nhap, /khach-hang, /doi-tac, /quan-tri/*)
  if (cleanPath === '/du-an' || cleanPath.startsWith('/du-an/')) {
    return { view: 'projects', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanPath === '/dang-nhap') {
    return { view: 'login', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanPath === '/khach-hang') {
    return { view: 'customer', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanPath === '/doi-tac/du-an') {
    return { view: 'partner', tab: 'dashboard', partnerTab: 'projects' };
  }
  if (cleanPath === '/doi-tac' || cleanPath.startsWith('/doi-tac/')) {
    return { view: 'partner', tab: 'dashboard', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/bang-hang') {
    return { view: 'admin', tab: 'inventory', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/khach-hang') {
    return { view: 'admin', tab: 'customers', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/video') {
    return { view: 'admin', tab: 'media', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/web') {
    return { view: 'admin', tab: 'web', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/bao-mat') {
    return { view: 'admin', tab: 'security', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/tro-ly-ai') {
    return { view: 'admin', tab: 'ai-assistant', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/dang-tin') {
    return { view: 'admin', tab: 'listings', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/du-an') {
    return { view: 'admin', tab: 'project', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri/cong-viec') {
    return { view: 'admin', tab: 'tasks', partnerTab: 'overview' };
  }
  if (cleanPath === '/quan-tri' || cleanPath.startsWith('/quan-tri/')) {
    return { view: 'admin', tab: 'dashboard', partnerTab: 'overview' };
  }

  return { view: 'public', tab: 'dashboard', partnerTab: 'overview' };
}

/**
 * Địa chỉ có thật của web: "/" (và "/index.html") cùng các địa chỉ màn hình ở trên
 * (/du-an, /dang-nhap, /khach-hang, /doi-tac..., /quan-tri...).
 * Máy chủ dùng hàm này để trả trang "Không tìm thấy" (mã 404) cho mọi địa chỉ khác.
 */
export function isKnownAppPath(pathname = '/'): boolean {
  const cleanPath = (pathname || '/').trim().toLowerCase().replace(/\/+$/, '') || '/';
  if (cleanPath === '/' || cleanPath === '/index.html') return true;
  return resolveRouteFromLocation(cleanPath, '').view !== 'public';
}

export function buildPathForRoute(
  view: AppView,
  adminTab: AdminTab = 'dashboard',
  partnerTab: PartnerTab = 'overview',
): string {
  if (view === 'public') return '/';
  if (view === 'projects') return '/du-an';
  if (view === 'login') return '/dang-nhap';
  if (view === 'customer') return '/khach-hang';
  if (view === 'partner') {
    return partnerTab === 'projects' ? '/doi-tac/du-an' : '/doi-tac';
  }
  return ADMIN_TAB_PATHS[adminTab] ?? '/quan-tri';
}

export interface RouteMetadata {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  canonicalPath: string;
}

export function getRouteMetadata(
  view: AppView,
  adminTab: AdminTab = 'dashboard',
  partnerTab: PartnerTab = 'overview',
  homeTitle?: string,
): RouteMetadata {
  const canonicalPath = buildPathForRoute(view, adminTab, partnerTab);
  switch (view) {
    case 'public':
      return {
        title: homeTitle?.trim() || MY_LAM_HOME_TITLE,
        description:
          'Đô thị nghỉ dưỡng khoáng nóng Vinhomes Mỹ Lâm quy mô 540,25 ha tại Tuyên Quang — nguồn khoáng nóng 63–65°C, 4 phân khu, Vinpearl Resort Tuyên Quang, VinWonders và sân golf 18 hố.',
        robots: 'index, follow',
        canonicalPath: '/',
      };
    case 'projects':
      return {
        title: 'Danh mục 46 dự án phân phối toàn quốc | Vinhomes Mỹ Lâm',
        description:
          'Tra cứu nhanh danh mục 46 dự án bất động sản trên 3 miền Bắc – Trung – Nam theo tỉnh thành, loại hình, chủ đầu tư và đăng ký tư vấn trực tiếp.',
        robots: 'index, follow',
        canonicalPath: '/du-an',
      };
    case 'login':
      return {
        title: 'Đăng nhập cổng thông tin | Vinhomes Mỹ Lâm',
        description: 'Đăng nhập cổng Khách hàng, Đối tác phân phối và Quản trị dự án Vinhomes Mỹ Lâm.',
        robots: 'noindex, nofollow',
        canonicalPath,
      };
    case 'customer':
      return {
        title: 'Cổng Khách hàng | Vinhomes Mỹ Lâm',
        description: 'Theo dõi căn quan tâm và lịch hẹn tham quan thực tế tại Vinhomes Mỹ Lâm.',
        robots: 'noindex, nofollow',
        canonicalPath,
      };
    case 'partner':
      return {
        title: 'Cổng Đối tác phân phối | Vinhomes Mỹ Lâm',
        description: 'Quản lý khách giới thiệu, hoa hồng và giỏ hàng đối tác.',
        robots: 'noindex, nofollow',
        canonicalPath,
      };
    case 'admin':
      return {
        title: adminTab === 'media' ? 'Quản lý video | Vinhomes Mỹ Lâm' : 'Hệ thống Quản trị CRM | Vinhomes Mỹ Lâm',
        description: 'Không gian quản trị nội bộ dự án Vinhomes Mỹ Lâm.',
        robots: 'noindex, nofollow',
        canonicalPath,
      };
  }
}

