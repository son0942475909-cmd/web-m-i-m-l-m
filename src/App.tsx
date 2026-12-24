import React, { Suspense, lazy, useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SpringTownProvider, useSpringTown } from './services/store';
import { PublicSite } from './components/public/PublicSite';
import { canAccessView } from './utils/realEstateLogic';
import { installDevtoolsGuard } from './security/devtoolsGuard';
import { installScreenGuard } from './security/screenGuard';
import { getRouteMetadata } from './services/routing';
import { projectSchema } from './services/projectSchema';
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
        <img src="/favicon.svg" width={48} height={48} alt="" />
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
  const { view, adminTab, partnerTab, activeRole, currentProfile, user, siteConfig } = useSpringTown();
  const showFaq = siteConfig.sectionOrder.includes('faq') && !siteConfig.hiddenSections.includes('faq');

  const isInternalView =
    (view === 'admin' && canAccessView(activeRole, 'admin')) ||
    (view === 'partner' && canAccessView(activeRole, 'partner'));
  const viewerEmail = currentProfile?.email || user?.email || '';

  useEffect(() => {
    captureSessionAttribution();
  }, []);

  useEffect(() => {
    const meta = getRouteMetadata(view, adminTab, partnerTab, siteConfig.seoTitle);
    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[name="robots"]', 'name', 'robots', meta.robots);

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    const origin = canonicalLink.href ? new URL(canonicalLink.href).origin : window.location.origin;
    const canonicalUrl = origin + meta.canonicalPath;
    canonicalLink.setAttribute('href', canonicalUrl);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

    const existing = document.getElementById('project-schema');
    if (view !== 'public') {
      existing?.remove();
      return;
    }
    const schema = existing ?? document.createElement('script');
    schema.id = 'project-schema';
    schema.setAttribute('type', 'application/ld+json');
    const json = projectSchema(origin, showFaq);
    if (schema.textContent !== json) schema.textContent = json;
    if (!existing) document.head.appendChild(schema);
  }, [view, adminTab, partnerTab, showFaq, siteConfig.seoTitle]);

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

