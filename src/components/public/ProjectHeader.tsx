import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, Phone, UserRound, X } from 'lucide-react';
import type { SiteSectionKey } from '../../types/realEstate';
import { useModalBehavior } from '../../hooks/useModalBehavior';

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

export function projectLinks(sections: SiteSectionKey[]) {
  return sections.flatMap((key) => {
    if (key === 'header' || key === 'metrics' || !Object.hasOwn(destinations, key)) return [];
    // "Tìm căn mẫu" chỉ có khi quản trị bật bảng hàng mẫu.
    if (key === 'hero' && !sections.includes('products')) return [];
    const [anchor, title] = destinations[key];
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
        Vinhomes<small>Mỹ Lâm</small>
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
}: ProjectHeaderProps) {
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [activeAnchor, setActiveAnchor] = useState<string>('');
  const [scrollProgress, setScrollProgress] = useState(0);
  useModalBehavior(open, () => menu.current?.close());

  useEffect(() => {
    const primaryLinks = links.filter((link) => link.primary);
    const updateScrollState = () => {
      const y = window.scrollY;
      setAtTop(y < 20);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));
      if (y < 20 || primaryLinks.length === 0) {
        setActiveAnchor('');
        return;
      }
      const threshold = 132;
      let current = '';
      for (const link of primaryLinks) {
        const el = document.getElementById(link.href.slice(1));
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= threshold) {
          current = link.href;
        }
      }
      // Clear highlight once scrolled completely past the last primary section
      const lastLink = primaryLinks[primaryLinks.length - 1];
      const lastEl = lastLink ? document.getElementById(lastLink.href.slice(1)) : null;
      if (lastEl && lastEl.getBoundingClientRect().bottom < threshold) {
        current = '';
      }
      setActiveAnchor(current);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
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
        style={{ transform: `scaleX(${scrollProgress})` }}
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
          <nav aria-label="Menu dự án">
            {showTour && (
              <a href="#tham-quan" onClick={close}>
                Tham quan Mỹ Lâm <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
            {links.map((link) => (
              <a href={link.href} key={link.key} onClick={close}>
                {link.title}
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
