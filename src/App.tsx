import React, { Suspense, lazy, useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SpringTownProvider, useSpringTown } from './services/store';
import { PublicSite } from './components/public/PublicSite';
import { canAccessView } from './utils/realEstateLogic';
import { installDevtoolsGuard } from './security/devtoolsGuard';
import { installScreenGuard } from './security/screenGuard';
import { getRouteMetadata } from './services/routing';
import { captureSessionAttribution } from './utils/attribution';

const OtherProjectsView = lazy(() =>
  import('./components/public/OtherProjectsView').then((m) => ({ default: m.OtherProjectsView })),
);
const LoginPortal = lazy(() =>
  import('./components/auth/LoginPortal').then((m) => ({ default: m.LoginPortal })),
);
const AdminLayout = lazy(() =>
  import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const CustomerPortal = lazy(() =>
  import('./components/portals/CustomerPortal').then((m) => ({ default: m.CustomerPortal })),
);
const PartnerPortal = lazy(() =>
  import('./components/portals/PartnerPortal').then((m) => ({ default: m.PartnerPortal })),
);

function RouteFallback() {
  return (
    <div
      className="min-h-screen bg-[#F4EFEA] text-[#17221E] flex items-center justify-center p-6"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="w-10 h-10 rounded-xl bg-[#12201C] border border-[#D4A373] text-[#F4EFEA] text-xs font-bold flex items-center justify-center animate-pulse">
          ML
        </div>
        <p className="text-xs font-semibold tracking-[0.12em] text-[#52605A]">
          ĐANG TẢI KHÔNG GIAN VINHOMES MỸ LÂM...
        </p>
      </div>
    </div>
  );
}

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function AppShell() {
  const { view, adminTab, partnerTab, activeRole, currentProfile, user } = useSpringTown();

  const isInternalView =
    (view === 'admin' && canAccessView(activeRole, 'admin')) ||
    (view === 'partner' && canAccessView(activeRole, 'partner'));
  const viewerEmail = currentProfile?.email || user?.email || '';

  useEffect(() => {
    captureSessionAttribution();
  }, []);

  useEffect(() => {
    const meta = getRouteMetadata(view, adminTab, partnerTab);
    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[name="robots"]', 'name', 'robots', meta.robots);

    const canonicalUrl = `${window.location.origin}${meta.canonicalPath}`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  }, [view, adminTab, partnerTab]);

  useEffect(() => {
    return installDevtoolsGuard({ isInternalView });
  }, [isInternalView]);

  useEffect(() => {
    return installScreenGuard({
      isInternalView,
      viewerEmail,
    });
  }, [isInternalView, viewerEmail]);

  if (view === 'public') {
    return <PublicSite />;
  }

  return (
    <Suspense fallback={<RouteFallback />}>
      {view === 'projects' && <OtherProjectsView />}
      {view === 'login' && <LoginPortal />}
      {view === 'admin' && (canAccessView(activeRole, 'admin') ? <AdminLayout /> : <LoginPortal />)}
      {view === 'customer' &&
        (canAccessView(activeRole, 'customer') ? <CustomerPortal /> : <LoginPortal />)}
      {view === 'partner' &&
        (canAccessView(activeRole, 'partner') ? <PartnerPortal /> : <LoginPortal />)}
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SpringTownProvider>
        <AppShell />
      </SpringTownProvider>
    </ErrorBoundary>
  );
}

