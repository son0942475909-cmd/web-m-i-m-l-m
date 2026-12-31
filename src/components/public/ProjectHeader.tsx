import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Menu, Moon, Phone, Sun, UserRound, X } from 'lucide-react';
import type { SiteSectionKey } from '../../types/realEstate';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import type { PublicThemeMode } from '../../hooks/usePublicTheme';

const destinations = {
  hero: ['tim-can', 'Tìm căn mẫu'],
  overview: ['tong-quan', 'Tổng quan'],
  location: ['vi-tri', 'Vị trí'],
  subdivisions: ['phan-khu', 'Phân khu'],
  amenities: ['tien-ich', 'Tiện ích'],
  legal: ['phap-ly', 'Pháp lý'],
  products: ['san-pham', 'Bảng hàng mẫu'],
  gallery: ['hinh-anh', 'Thư viện ảnh'],
  faq: ['hoi-dap', 'Hỏi đáp'],
  news: ['tin-tuc', 'Tin tức'],
  contact: ['dang-ky', 'Nhận tư vấn'],
} as const;

export function projectLinks(sections: SiteSectionKey[], hasVideos = false) {
  return sections.flatMap((key) => {
    if (key === 'header' || key === 'metrics' || !Object.hasOwn(destinations, key)) return [];
    // "Tìm căn mẫu" chỉ có khi quản trị bật bảng hàng mẫu.
    if (key === 'hero' && !sections.includes('products')) return [];
    const [anchor, label] = destinations[key];
    const title = key === 'gallery' && hasVideos ? 'Ảnh và video' : label;
    const primary = ['overview', 'location', 'subdivisions', 'amenities', 'legal'].includes(key);
    return [{ key, title, href: '#' + anchor, primary }];
  });
}

interface ProjectHeaderProps {
  links: ReturnType<typeof projectLinks>;
  overlay: boolean;
  showTour: boolean;
  hotline: string;
  digits: string;
  account: string;
  onAccount: () => void;
  onProjects: () => void;
  themeMode?: PublicThemeMode;
  isNight?: boolean;
  onToggleTheme?: () => void;
  onSelectThemeMode?: (mode: PublicThemeMode) => void;
}

export function ProjectWordmark({
  href = '#top',
  onClick,
}: {
  href?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <svg
        width="49"
        height="48"
        viewBox="0 0 52 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 32V24a21 21 0 1 1 42 0v8M10 25l8-8 14 14M22 21l9-10 16 18M34 20l5 6" />
        <circle cx="20" cy="11.5" r="3" fill="currentColor" stroke="none" />
        <path d="M2 34q12-9 24-2t24-2M6 38q10-7 20-2t20 1M12 41q7-4 14-1t14 2M20 44l9 1" />
      </svg>
      <span>
        Vinhomes{' '}<small>Mỹ Lâm</small>
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="ml-brand text-left cursor-pointer"
        aria-label="Vinhomes Mỹ Lâm · Về trang chủ"
      >
        {content}
      </button>
    );
  }

  return (
    <a href={href} className="ml-brand" aria-label="Vinhomes Mỹ Lâm · Về đầu trang">
      {content}
    </a>
  );
}

export function ProjectHeader({
  links,
  overlay,
  showTour,
  hotline,
  digits,
  account,
  onAccount,
  onProjects,
  themeMode = 'auto',
  isNight = false,
  onToggleTheme,
  onSelectThemeMode,
}: ProjectHeaderProps) {
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [activeAnchor, setActiveAnchor] = useState<string>('');
  const progress = useRef<HTMLSpanElement>(null);
  useModalBehavior(open, () => menu.current?.close());

  useEffect(() => {
    const primary = links.filter((link) => link.primary);
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const range = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const current = y < 20 ? undefined : primary.find(({ href }) => {
        const bounds = document.getElementById(href.slice(1))?.getBoundingClientRect();
        return bounds && bounds.top <= 132 && bounds.bottom > 132;
      });
      setAtTop(y < 20);
      setActiveAnchor(current?.href ?? '');
      // Scrolling between two points in one section shouldn't re-render the entire nav.
      if (progress.current) progress.current.style.transform = `scaleX(${Math.min(1, Math.max(0, y / range))})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [links]);

  const close = () => menu.current?.close();
  const contact = links.find((link) => link.key === 'contact');
  return (
    <header className="ml-header" data-overlay={overlay} data-clear={overlay && atTop}>
      <div className="ml-header-inner">
        <ProjectWordmark />
        <nav aria-label="Điều hướng chính" className="ml-nav">
          {links
            .filter((link) => link.primary)
            .map((link) => (
              <a
                key={link.key}
                href={link.href}
                aria-current={!atTop && activeAnchor === link.href ? 'location' : undefined}
              >
                {link.title}
              </a>
            ))}
          <button type="button" onClick={onProjects}>
            Dự án khác
          </button>
        </nav>
        <div className="ml-shortcuts">
          {overlay && atTop && links.some((link) => link.key === 'overview') && (
            <a className="ml-quick-overview" href="#tong-quan">
              Tổng quan <ArrowDown size={14} aria-hidden="true" />
            </a>
          )}
          {onToggleTheme && (
            <button
              type="button"
              data-testid="header-theme-toggle"
              data-night={isNight}
              onClick={onToggleTheme}
              aria-label={
                isNight
                  ? 'Chuyển sang giao diện Ban ngày'
                  : 'Chuyển sang giao diện Ban đêm khoáng nóng'
              }
              title={
                themeMode === 'auto'
                  ? `Tự động theo giờ (${isNight ? 'Đêm' : 'Ngày'}) · Nhấn để chuyển`
                  : isNight
                    ? 'Đang xem chế độ Đêm · Nhấn để sang Ngày'
                    : 'Đang xem chế độ Ngày · Nhấn để sang Đêm'
              }
              className="ml-theme-toggle"
            >
              {isNight ? (
                <Moon size={14} aria-hidden="true" />
              ) : (
                <Sun size={14} aria-hidden="true" />
              )}
              <span className="ml-theme-label">{isNight ? 'Đêm' : 'Ngày'}</span>
              {themeMode === 'auto' && <span className="ml-theme-auto-dot hidden sm:inline">Auto</span>}
            </button>
          )}
          <a href={`tel:${digits}`} data-testid="header-hotline" className="ml-hotline">
            <Phone size={16} aria-hidden="true" />
            {hotline}
          </a>
          {contact && (
            <a className="ml-header-cta" href={contact.href}>
              {contact.title}
              <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            className="ml-account"
            aria-label={account}
            title={account}
            onClick={onAccount}
          >
            <UserRound size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Mở menu"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls="project-menu"
            className="ml-menu-button"
            onClick={() => {
              menu.current?.showModal();
              setOpen(true);
            }}
          >
            <Menu size={24} aria-hidden="true" />
          </button>
        </div>
      </div>
      <span
        className="ml-progress"
        aria-hidden="true"
        ref={progress}
      />

      <dialog
        ref={menu}
        id="project-menu"
        className="ml-menu"
        aria-label="Menu dự án"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="ml-menu-inner">
          <div className="ml-menu-heading">
            <span>Vinhomes Mỹ Lâm</span>
            <button aria-label="Đóng menu" type="button" onClick={close}>
              <X aria-hidden="true" />
            </button>
          </div>
          {onSelectThemeMode && (
            <div className="mt-4 pt-3 border-t border-current/15 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75">
                Không gian hiển thị
              </p>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Chọn chế độ Ngày Đêm">
                {(
                  [
                    { id: 'light', label: 'Ngày' },
                    { id: 'dark', label: 'Đêm' },
                    { id: 'auto', label: 'Tự động' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={themeMode === opt.id}
                    onClick={() => onSelectThemeMode(opt.id)}
                    className={`min-h-10 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      themeMode === opt.id
                        ? 'bg-[#1B4332] text-[#F4D598] border-[#1B4332]'
                        : 'border-current/20 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <nav aria-label="Menu dự án">
            {showTour && (
              <a href="#tham-quan" onClick={close}>
                Tham quan Mỹ Lâm <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
            {links.map((link) => (
              <a
                href={link.href}
                key={link.key}
                aria-current={!atTop && activeAnchor === link.href ? 'location' : undefined}
                onClick={close}
              >
                <span className="inline-flex items-center gap-2">
                  {!atTop && activeAnchor === link.href && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1B4332]" aria-hidden="true" />
                  )}
                  {link.title}
                </span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => {
              close();
              onProjects();
            }}
          >
            Dự án khác
          </button>
          <button
            type="button"
            onClick={() => {
              close();
              onAccount();
            }}
          >
            {account}
          </button>
          <a href={`tel:${digits}`}>Hotline {hotline}</a>
          <a href={`https://zalo.me/${digits}`} target="_blank" rel="noopener noreferrer">
            Liên hệ qua Zalo
          </a>
        </div>
      </dialog>
    </header>
  );
}
