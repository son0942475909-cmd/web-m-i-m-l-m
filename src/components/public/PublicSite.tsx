import { useEffect, useState } from 'react';
import { ArrowUp, MessageCircle, PhoneCall } from 'lucide-react';
import type { SiteSectionKey, SubdivisionId } from '../../types/realEstate';
import {
  getRoleLabel,
  getVisibleOrderedSections,
  resolvePortalViewForRole,
} from '../../utils/realEstateLogic';
import { useSpringTown } from '../../services/store';
import { ProjectHeader, projectLinks } from './ProjectHeader';
import './project.css';
import { HeroSection, HeadlineMetrics } from './HeroSection';
import { OverviewLocationSection } from './OverviewLocationSection';
import { SubdivisionsProductsSection } from './SubdivisionsProductsSection';
import { MyLamInfoSections } from './MyLamInfoSections';
import { GalleryNewsContactSection } from './GalleryNewsContactSection';

export function PublicSite() {
  const { siteConfig, navigate, setSelectedInterestPrefill, activeRole, news } = useSpringTown();
  const [inventoryZone, setInventoryZone] = useState<SubdivisionId | 'ALL'>('ALL');
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 650);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const visibleSections = getVisibleOrderedSections(siteConfig).filter(
    (key) => key !== 'news' || news.some((article) => article.published),
  );
  const links = projectLinks(visibleSections);
  const showHeader = visibleSections.includes('header');
  const showContact = visibleSections.includes('contact');
  // Bảng hàng mẫu: chỉ hiện khi quản trị bật mục "Bảng hàng mẫu tham khảo" (Quản trị → Web).
  // Khi tắt, ẩn luôn ô tìm căn, dòng menu và dòng "Bảng hàng mẫu" trên thẻ phân khu.
  const showSampleInventory = visibleSections.includes('products');
  const heroFirst = visibleSections.find((key) => key !== 'header') === 'hero';

  const hotlineDisplay =
    siteConfig.hotline && /\d/.test(siteConfig.hotline)
      ? siteConfig.hotline.trim()
      : '0355 279 669';
  const hotlineDigits = hotlineDisplay.replace(/\D/g, '') || '0355279669';

  const handlePortalShortcut = () => {
    if (activeRole) {
      navigate(resolvePortalViewForRole(activeRole));
    } else {
      navigate('login');
    }
  };

  const portalLinkLabel = activeRole ? getRoleLabel(activeRole) : 'Đăng nhập';

  const handleSelectInterest = (label: string) => {
    setSelectedInterestPrefill(label);
    const form = document.getElementById('tu-van');
    if (!form) return;
    if (window.location.hash !== '#tu-van') history.pushState(null, '', '#tu-van');
    form.focus({ preventScroll: true });
    form.scrollIntoView({ behavior: 'instant', block: 'start' });
  };

  const renderSection = (key: SiteSectionKey) => {
    switch (key) {
      case 'hero':
        return (
          <HeroSection
            key="hero"
            showAmenities={visibleSections.includes('amenities')}
            showZones={visibleSections.includes('subdivisions')}
            showUnitSearch={showSampleInventory}
            onSelectUnitForInquiry={showContact ? handleSelectInterest : undefined}
          />
        );
      case 'metrics':
        return <HeadlineMetrics key="metrics" />;
      case 'overview':
        return <OverviewLocationSection key="overview" showOverview={true} showLocation={false} />;
      case 'location':
        return <OverviewLocationSection key="location" showOverview={false} showLocation={true} />;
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
            showNews={false}
            showContact={false}
          />
        );
      case 'faq':
        return (
          <MyLamInfoSections key="faq" showAmenities={false} showLegal={false} showFaq={true} />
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

      <main className="flex-1">
        {visibleSections.filter((key) => key !== 'header').map((key) => renderSection(key))}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#F4EFEA] border-t border-[#E0D8CE] py-12">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#E0D8CE]">
            <div className="md:shrink-0">
              <p className="text-base font-bold tracking-[0.12em] text-[#12201C]">
                VINHOMES MỸ LÂM
              </p>
              <p
                className="text-xs text-[#52605A] mt-1 font-mono-tabular flex flex-wrap items-center gap-x-2.5 gap-y-1"
                data-testid="footer-hotline"
              >
                <a
                  href={`tel:${hotlineDigits}`}
                  className="hover:text-[#1B4332] font-semibold whitespace-nowrap"
                >
                  Hotline: {hotlineDisplay}
                </a>
                <span aria-hidden="true" className="text-[#9AA8A1]">
                  |
                </span>
                <a
                  href={`https://zalo.me/${hotlineDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#1B4332] font-semibold whitespace-nowrap"
                >
                  Zalo: {hotlineDisplay}
                </a>
                {/* Chỉ hiện tên miền khi quản trị đã nhập tên miền thật (không hiện địa chỉ giả "example") */}
                {siteConfig.domain.trim() && !siteConfig.domain.includes('example.') && (
                  <>
                    <span aria-hidden="true" className="text-[#9AA8A1]">
                      |
                    </span>
                    <span className="whitespace-nowrap">{siteConfig.domain}</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#45544E]">
              {links
                .filter((link) => link.primary || link.key === 'faq')
                .map((link) => (
                  <a key={link.key} href={link.href} className="hover:text-[#12201C]">
                    {link.title}
                  </a>
                ))}
              <a href="/chinh-sach-bao-mat.html" className="hover:text-[#12201C]">
                Chính sách bảo mật
              </a>
              <button
                type="button"
                onClick={() => navigate('projects')}
                className="hover:text-[#12201C] cursor-pointer"
              >
                Dự án khác
              </button>
              <button
                type="button"
                onClick={() => navigate('login')}
                className="text-[#1B4332] font-semibold hover:underline underline-offset-4 cursor-pointer"
              >
                Đăng nhập (Khách hàng · Đối tác · Quản trị)
              </button>
            </div>
          </div>

          <p className="text-xs text-[#687871] leading-relaxed max-w-4xl">
            Trang do đơn vị phân phối lập để giới thiệu thông tin dự án, không phải website chính
            thức của chủ đầu tư. Dự án hiện chưa mở bán chính thức; sơ đồ phân khu không phải mặt
            bằng chính thức. Nguồn đối chiếu: báo chí, văn bản cơ quan nhà nước (cập nhật 23/12/2026)
            và tổng quan dự án trên ssmneo.vn.
          </p>
        </div>
      </footer>

      {/* Mobile contact bar and desktop shortcuts */}
      <div
        className="ml-contact fixed bottom-0 inset-x-0 z-40 flex items-center justify-center gap-2 bg-white border-t border-[#DFD7CC] p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:flex-col sm:items-end sm:p-0 sm:border-0 sm:bg-transparent"
        aria-label="Liên hệ nhanh"
        data-testid="floating-contact-actions"
      >
        {showBackToTop && (
          <button
            type="button"
            aria-label="Lên đầu trang"
            title="Lên đầu trang"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#12201C]/90 text-[#F4D598] border border-white/15 shadow-md hover:bg-[#12201C] transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        {showContact && (
          <a
            href="#dang-ky"
            className="sm:hidden flex-1 text-center py-3 rounded-full bg-[#F2DEB9] text-[#143C32] font-semibold text-sm"
          >
            Nhận tư vấn
          </a>
        )}
        <a
          href={`https://zalo.me/${hotlineDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat Zalo ${hotlineDisplay}`}
          className="h-11 px-3.5 rounded-full bg-white border border-[#D4A373] text-[#1B4332] shadow-md hover:bg-[#F9F6F2] inline-flex items-center gap-2 text-xs font-bold transition-colors"
        >
          <MessageCircle className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
          <span>Zalo</span>
        </a>
        <a
          href={`tel:${hotlineDigits}`}
          aria-label={`Gọi hotline ${hotlineDisplay}`}
          className="h-11 px-3.5 rounded-full text-white shadow-md inline-flex items-center gap-2 text-xs font-bold transition-opacity hover:opacity-95"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <PhoneCall className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
          <span className="font-mono-tabular">Gọi</span>
        </a>
      </div>
    </div>
  );
}
