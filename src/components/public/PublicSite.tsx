import { Fragment, memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ArrowUp, MessageCircle, PhoneCall } from 'lucide-react';
import type { SiteSectionKey, SubdivisionId } from '../../types/realEstate';
import {
  getRoleLabel,
  getVisibleOrderedSections,
  resolvePortalViewForRole,
} from '../../utils/realEstateLogic';
import { usePublicSite } from '../../services/store';
import { ProjectHeader, ProjectWordmark, projectLinks } from './ProjectHeader';
import './project.css';
import { HeroSection, HeadlineMetrics } from './HeroSection';
import { OverviewLocationSection } from './OverviewLocationSection';
import { SubdivisionsProductsSection } from './SubdivisionsProductsSection';
import { MyLamInfoSections } from './MyLamInfoSections';
import { GalleryNewsContactSection } from './GalleryNewsContactSection';
import { ProjectVideos } from './ProjectVideos';

export const PublicSite = memo(function PublicSite() {
  const { siteConfig, navigate, setSelectedInterestPrefill, activeRole, news, videos } = usePublicSite();
  const [inventoryZone, setInventoryZone] = useState<SubdivisionId | 'ALL'>('ALL');

  const visibleSections = useMemo(() => getVisibleOrderedSections(siteConfig).filter(
    (key) => key !== 'news' || news.some((article) => article.published),
  ), [siteConfig, news]);
  const links = useMemo(() => projectLinks(visibleSections, videos.length > 0), [visibleSections, videos.length]);
  const showHeader = visibleSections.includes('header');
  const showContact = visibleSections.includes('contact');
  const showTourLinks = visibleSections.includes('hero') && visibleSections.includes('amenities');
  // Bảng hàng mẫu: chỉ hiện khi quản trị bật mục "Bảng hàng mẫu tham khảo" (Quản trị → Web).
  // Khi tắt, ẩn luôn ô tìm căn, dòng menu và dòng "Bảng hàng mẫu" trên thẻ phân khu.
  const showSampleInventory = visibleSections.includes('products');
  const heroFirst = visibleSections.find((key) => key !== 'header') === 'hero';

  // Give the camera the first render on a fresh visit. Deep links and reordered pages
  // mount their destinations immediately. React schedules the rest without a timer.
  const showDetails = useDeferredValue(true, !heroFirst || Boolean(window.location.hash));
  const showVideosSection = showDetails && videos.length > 0 && visibleSections.includes('gallery');
  const mainSections = useMemo(
    () => visibleSections.filter((key) => key !== 'header' && (showDetails || key === 'hero')),
    [visibleSections, showDetails],
  );
  const videoAnchor: SiteSectionKey | null = mainSections.includes('metrics')
    ? 'metrics'
    : mainSections.includes('hero')
      ? 'hero'
      : null;

  // A shared section URL can arrive before React has mounted its fragment target.
  // Align it after fonts settle, unless the visitor has already started navigating.
  useEffect(() => {
    const hash = window.location.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target || !target.closest('main') || hash.startsWith('#tham-quan')) return;
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    const align = () => {
      if (!cancelled && window.location.hash === hash) {
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    };
    align();
    const frame = requestAnimationFrame(() => { void document.fonts.ready.then(align); });
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    events.forEach((event) => window.addEventListener(event, cancel, { once: true, passive: true }));
    return () => {
      cancel();
      cancelAnimationFrame(frame);
      events.forEach((event) => window.removeEventListener(event, cancel));
    };
  }, [showDetails]);

  const hotlineDisplay =
    siteConfig.hotline && /\d/.test(siteConfig.hotline)
      ? siteConfig.hotline.trim()
      : '0393 375 000';
  const hotlineDigits = hotlineDisplay.replace(/\D/g, '') || '0393375000';

  const handlePortalShortcut = () => {
    if (activeRole) {
      navigate(resolvePortalViewForRole(activeRole));
    } else {
      navigate('login');
    }
  };

  const portalLinkLabel = activeRole ? getRoleLabel(activeRole) : 'Đăng nhập';

  const handleSelectInterest = useCallback((label: string) => {
    setSelectedInterestPrefill(label);
    const form = document.getElementById('tu-van');
    if (!form) return;
    if (window.location.hash !== '#tu-van') history.pushState(null, '', '#tu-van');
    form.focus({ preventScroll: true });
    form.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, [setSelectedInterestPrefill]);

  const renderSection = (key: SiteSectionKey) => {
    switch (key) {
      case 'hero':
        return (
          <HeroSection
            key="hero"
            showAmenities={visibleSections.includes('amenities')}
            showZones={visibleSections.includes('subdivisions')}
            showVideos={showVideosSection}
            showUnitSearch={showSampleInventory}
            onSelectUnitForInquiry={showContact ? handleSelectInterest : undefined}
          />
        );
      case 'metrics':
        return <HeadlineMetrics key="metrics" />;
      case 'overview':
        return <OverviewLocationSection key="overview" showOverview={true} showLocation={false} showTour={showTourLinks} />;
      case 'location':
        return <OverviewLocationSection key="location" showOverview={false} showLocation={true} showTour={showTourLinks} />;
      case 'subdivisions':
        return (
          <SubdivisionsProductsSection
            key="subdivisions"
            showSubdivisions={true}
            showProducts={false}
            selectedSubdivision={inventoryZone}
            setSelectedSubdivision={showSampleInventory ? setInventoryZone : undefined}
            onSelectInterest={showContact ? handleSelectInterest : undefined}
          />
        );
      case 'amenities':
        return (
          <MyLamInfoSections
            key="amenities"
            showAmenities={true}
            showTour={visibleSections.includes('hero')}
            showLegal={false}
            showFaq={false}
          />
        );
      case 'legal':
        return (
          <MyLamInfoSections key="legal" showAmenities={false} showLegal={true} showFaq={false} />
        );
      case 'products':
        return (
          <SubdivisionsProductsSection
            key="products"
            showSubdivisions={false}
            showProducts={true}
            selectedSubdivision={inventoryZone}
            setSelectedSubdivision={setInventoryZone}
            onSelectInterest={showContact ? handleSelectInterest : undefined}
          />
        );
      case 'gallery':
        return (
          <GalleryNewsContactSection
            key="gallery"
            showGallery={true}
            showTour={showTourLinks}
            canInquire={showContact}
            showNews={false}
            showContact={false}
          />
        );
      case 'faq':
        return (
          <MyLamInfoSections key="faq" showAmenities={false} showLegal={false} showFaq={true} showContact={showContact} />
        );
      case 'news':
        return (
          <GalleryNewsContactSection
            key="news"
            showGallery={false}
            showNews={true}
            showContact={false}
          />
        );
      case 'contact':
        return (
          <GalleryNewsContactSection
            key="contact"
            showGallery={false}
            showNews={false}
            showContact={true}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      id="top"
      className="ml-project min-h-screen flex flex-col text-[#17221E] overflow-x-clip"
      data-hero-first={heroFirst}
      data-header={showHeader}
    >
      <a className="ml-skip" href="#noi-dung">Đến nội dung chính</a>
      {showHeader && (
        <ProjectHeader
          links={links}
          overlay={heroFirst}
          showTour={visibleSections.includes('hero')}
          hotline={hotlineDisplay}
          digits={hotlineDigits}
          account={portalLinkLabel}
          onAccount={handlePortalShortcut}
          onProjects={() => navigate('projects')}
        />
      )}

      <main id="noi-dung" className="flex-1" tabIndex={-1}>
        {showVideosSection && !videoAnchor && (
          <ProjectVideos key="videos" showNextOverview={visibleSections.includes('overview')} />
        )}
        {mainSections.map((key) => (
          <Fragment key={key}>
            {renderSection(key)}
            {showVideosSection && key === videoAnchor && (
              <ProjectVideos showNextOverview={visibleSections.includes('overview')} />
            )}
          </Fragment>
        ))}
      </main>

      <footer className="ml-footer" hidden={!showDetails}>
        <div className="ml-inner">
          <div className="ml-footer-top">
            <ProjectWordmark />
            <div data-testid="footer-hotline" className="ml-footer-reach">
              <a href={`tel:${hotlineDigits}`}><PhoneCall size={17} aria-hidden="true" /> {hotlineDisplay}</a>
              <a href={`https://zalo.me/${hotlineDigits}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} aria-hidden="true" /> Zalo {hotlineDisplay}
              </a>
              {siteConfig.domain.trim() && !siteConfig.domain.includes('example.') && (
                <span>{siteConfig.domain}</span>
              )}
            </div>
          </div>
          <nav className="ml-footer-links" aria-label="Liên kết cuối trang">
            {links.filter((link) => link.primary || link.key === 'videos' || link.key === 'gallery' || link.key === 'faq').map((link) => (
              <a key={link.key} href={link.href}>{link.title}</a>
            ))}
            <button type="button" onClick={() => navigate('projects')}>Dự án khác</button>
            <a href="/chinh-sach-bao-mat.html">Chính sách bảo mật</a>
            <button type="button" onClick={handlePortalShortcut}>{portalLinkLabel}</button>
          </nav>
          <p>
            Đơn vị phân phối lập trang này để giới thiệu dự án. Đây không phải website chính
            thức của chủ đầu tư. Dự án chưa mở bán chính thức. Sơ đồ phân khu chỉ mang tính minh họa.
            Thông tin tổng hợp từ báo chí, văn bản cơ quan nhà nước và ssmneo.vn, cập nhật ngày 23/12/2026.
          </p>
        </div>
      </footer>

      {/* Mobile contact bar and desktop shortcuts */}
      <div
        role="region"
        className="ml-contact fixed bottom-0 inset-x-0 z-40 flex items-center justify-center gap-2 bg-white/95 backdrop-blur-md border-t border-[#DFD7CC] p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:flex-col sm:items-end sm:p-0 sm:border-0 sm:bg-transparent sm:backdrop-blur-none"
        aria-label="Liên hệ nhanh"
        data-testid="floating-contact-actions"
      >
        <BackToTop />
        {showContact && (
          <a
            href="#dang-ky"
            className="sm:hidden flex-1 text-center py-3 rounded-full bg-[#F4D598] text-[#0C2925] font-semibold text-sm shadow-sm active:scale-[0.98] transition-transform"
          >
            Nhận tư vấn
          </a>
        )}
        <a
          href={`https://zalo.me/${hotlineDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat Zalo ${hotlineDisplay}`}
          className="h-11 px-4 rounded-full bg-white border border-[#D4A373] text-[#1B4332] shadow-[var(--shadow-floating)] hover:bg-[#FAF7F2] hover:-translate-y-0.5 active:translate-y-0 inline-flex items-center gap-2 text-xs font-bold transition-all"
        >
          <MessageCircle className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
          <span>Zalo</span>
        </a>
        <a
          href={`tel:${hotlineDigits}`}
          aria-label={`Gọi hotline ${hotlineDisplay}`}
          className="h-11 px-4 rounded-full text-white shadow-[var(--shadow-floating)] inline-flex items-center gap-2 text-xs font-bold transition-all hover:opacity-95 hover:-translate-y-0.5 active:translate-y-0"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <PhoneCall className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
          <span className="font-mono-tabular">Gọi</span>
        </a>
      </div>
    </div>
  );
});

function BackToTop() {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 650);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!showBackToTop) return null;
  return (
    <button
      type="button"
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      onClick={() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      }}
      className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#0C2925]/92 text-[#F4D598] border border-white/15 shadow-[var(--shadow-floating)] hover:bg-[#0C2925] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
    >
      <ArrowUp className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}
