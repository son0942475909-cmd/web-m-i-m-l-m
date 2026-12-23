import React from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  Lock,
  MapPin,
  Newspaper,
  Tag,
} from 'lucide-react';
import {
  getProjectLocationHighlights,
  getProjectProgressMilestones,
  type CatalogProject,
} from '../../data/partnerProjects';
import type {
  InternalFeaturedUnit,
  InternalProjectNewsItem,
} from '../../data/internalProjects';

interface ProjectInsightsProps {
  project: CatalogProject;
  showInternal: boolean;
  featuredUnits?: InternalFeaturedUnit[];
  projectNews?: InternalProjectNewsItem[];
  updatedDate?: string;
  sourceNote?: string;
  internalError?: string | null;
}

function getSafeExternalUrl(raw?: string): string {
  if (!raw) return 'https://ssmneo.vn';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fall back below
  }
  return 'https://ssmneo.vn';
}

const PRICE_TYPE_BADGE: Record<string, string> = {
  'giá niêm yết': 'bg-[#F4EFEA] text-[#33413B]',
  'giá TTS': 'bg-[#EDF4F0] text-[#1B4332]',
  'giá vay': 'bg-[#EFF6FF] text-[#1D4ED8]',
  'giỏ ngân hàng': 'bg-[#FEF3C7] text-[#92400E]',
  'giá TTTĐ': 'bg-[#F3E8FF] text-[#6B21A8]',
};

export function ProjectInsights({
  project,
  showInternal,
  featuredUnits = [],
  projectNews = [],
  updatedDate = '14/12/2026',
  sourceNote,
  internalError,
}: ProjectInsightsProps) {
  const locationPoints = getProjectLocationHighlights(project);
  const progressPoints = getProjectProgressMilestones(project);
  const progressUrl = getSafeExternalUrl(project.progressSourceUrl || project.sourceUrl);

  const matchingUnits = featuredUnits.filter((u) => u.projectId === project.id);
  const matchingNews = projectNews.filter((n) => n.projectId === project.id);

  return (
    <div className="space-y-4" data-testid="project-insights-panel">
      {/* Public & Member: Location + Progress */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#FAF7F3] border border-[#E5DDD2] p-4 space-y-2.5">
          <h4 className="text-xs font-bold text-[#12201C] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
            Vị trí &amp; kết nối
          </h4>
          <ul className="space-y-1.5">
            {locationPoints.map((point) => (
              <li key={point} className="text-xs text-[#33413B] leading-relaxed flex items-start gap-2">
                <span className="text-[#8B6234] font-bold">·</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-[#FAF7F3] border border-[#E5DDD2] p-4 space-y-2.5 flex flex-col justify-between">
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-[#12201C] flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
              Tiến độ xây dựng
            </h4>
            <ul className="space-y-1.5">
              {progressPoints.map((milestone) => (
                <li
                  key={milestone}
                  className="text-xs text-[#33413B] leading-relaxed flex items-start gap-2"
                >
                  <span className="text-[#1B4332] font-bold">·</span>
                  <span>{milestone}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="pt-2 border-t border-[#EAE2D9] flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#5E6B64]">Ảnh tiến độ xem trực tiếp tại nguồn</span>
            <a
              href={progressUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline shrink-0"
            >
              Xem ảnh tiến độ
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Member-Only (Admin & Partner) Internal Insights */}
      {showInternal && (
        <div
          className="rounded-xl bg-[#F4EFEA] border border-[#DFD7CC] p-4 space-y-4"
          data-testid="project-internal-insights"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-[#12201C] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#8B6234]" aria-hidden="true" />
              Thông tin nội bộ thành viên · Quỹ căn nổi bật &amp; Tin dự án
            </h4>
            <span className="text-[11px] font-mono-tabular text-[#5E6B64]">
              Cập nhật {updatedDate}
            </span>
          </div>

          {internalError && (
            <p className="text-xs text-[#92400E] bg-[#FEF3C7] border border-[#F5D688] rounded-lg px-3 py-2">
              {internalError}
            </p>
          )}

          {/* Featured Units */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#52605A] flex items-center gap-1.5">
              <Tag className="w-3 h-3 text-[#1B4332]" aria-hidden="true" />
              Quỹ căn nổi bật ({matchingUnits.length})
            </p>
            {matchingUnits.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {matchingUnits.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-[#E2D9CE] rounded-lg p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-bold text-[#12201C]">
                        {item.code}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                          PRICE_TYPE_BADGE[item.priceLabelType] ?? 'bg-[#F4EFEA] text-[#33413B]'
                        }`}
                      >
                        {item.priceLabelType}
                      </span>
                    </div>
                    <p className="text-xs text-[#33413B]">{item.unitType}</p>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono-tabular text-sm font-bold text-[#1B4332]">
                        {item.priceDisplay}
                      </span>
                      <span className="text-[10px] text-[#687871] font-mono-tabular">
                        {item.updatedDate}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5E6B64] leading-snug">{item.note}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#5E6B64] bg-white/75 border border-[#E5DDD2] rounded-lg px-3 py-2">
                Chưa có căn nổi bật riêng cho dự án này trong đợt tổng hợp {updatedDate}. Kiểm tra
                trực tiếp giỏ hàng phân phối khi tư vấn khách.
              </p>
            )}
          </div>

          {/* Project News */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#52605A] flex items-center gap-1.5">
              <Newspaper className="w-3 h-3 text-[#1B4332]" aria-hidden="true" />
              Tin dự án ({matchingNews.length})
            </p>
            {matchingNews.length > 0 ? (
              <div className="space-y-1.5">
                {matchingNews.map((news) => (
                  <div
                    key={news.id}
                    className="bg-white border border-[#E2D9CE] rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#12201C]">{news.title}</p>
                      <p className="text-[11px] text-[#687871] font-mono-tabular">{news.date}</p>
                    </div>
                    <a
                      href={getSafeExternalUrl(news.sourceUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline shrink-0"
                    >
                      Đọc nguồn
                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#5E6B64] bg-white/75 border border-[#E5DDD2] rounded-lg px-3 py-2">
                Chưa có tin riêng gắn cho dự án này — theo dõi cập nhật tổng hợp trên trang nguồn.
              </p>
            )}
          </div>

          <p className="text-[11px] text-[#5E6B64] leading-relaxed border-t border-[#E0D8CE] pt-2.5">
            {sourceNote ||
              `Dữ liệu nội bộ cập nhật ngày ${updatedDate}. Giá có thể thay đổi theo giỏ hàng thực tế — kiểm tra lại trước khi báo khách.`}
          </p>
        </div>
      )}
    </div>
  );
}
