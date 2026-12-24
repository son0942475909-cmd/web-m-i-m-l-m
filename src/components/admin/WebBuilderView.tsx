import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ExternalLink, GripVertical } from 'lucide-react';
import { SECTION_LABELS } from '../../data/projectData';
import type { AccentTheme, SiteConfig, SiteSectionKey } from '../../types/realEstate';
import { reorderSection, toggleSectionVisibility } from '../../utils/realEstateLogic';
import { useSpringTown } from '../../services/store';

const ACCENT_THEMES: { id: AccentTheme; name: string; swatch: string; note: string }[] = [
  { id: 'forest', name: 'Xanh rừng Mỹ Lâm', swatch: '#1B4332', note: 'Mặc định · xanh rừng, kem & cát ấm' },
  { id: 'jade', name: 'Ngọc bích Mỹ Lâm', swatch: '#0F5143', note: 'Bản trước · suối khoáng & rừng' },
  { id: 'obsidian', name: 'Đá khoáng trầm', swatch: '#182226', note: 'Tối giản hiện đại' },
  { id: 'bronze', name: 'Đồng ấm nghỉ dưỡng', swatch: '#7C582B', note: 'Sang trọng cổ điển' },
];

export function WebBuilderView() {
  const { siteConfig, updateSiteConfig, navigate } = useSpringTown();
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setDraft(siteConfig);
  }, [siteConfig]);

  const commitConfig = async (next: SiteConfig) => {
    setDraft(next);
    await updateSiteConfig(next);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2200);
  };

  const handleToggleSection = (key: SiteSectionKey) => {
    const nextHidden = toggleSectionVisibility(draft.hiddenSections, key);
    void commitConfig({ ...draft, hiddenSections: nextHidden });
  };

  const handleMove = (fromIndex: number, toIndex: number) => {
    const nextOrder = reorderSection(draft.sectionOrder, fromIndex, toIndex);
    void commitConfig({ ...draft, sectionOrder: nextOrder });
  };

  const handleGeneralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await commitConfig(draft);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C]">
            Web dự án
          </h1>
          <p className="text-xs text-[#52605A] mt-1">
            Tùy chỉnh bố cục trang chủ, thông tin liên hệ và sắc thái thương hiệu trực tiếp
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5143]">
              <Check className="w-4 h-4" aria-hidden="true" />
              Đã cập nhật trực tiếp lên web
            </span>
          )}
          <button
            type="button"
            onClick={() => navigate('public')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            Xem trang web thực tế
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Section Ordering & Visibility */}
        <section className="lg:col-span-6 bg-white border border-[#E2E7E4] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#12201C]">Các phần trên trang</h2>
            <p className="text-xs text-[#52605A] mt-0.5">
              Kéo thả hoặc dùng nút mũi tên để đổi thứ tự · bật/tắt để ẩn hiện trên trang chủ
            </p>
          </div>

          <ul className="divide-y divide-[#E6EBE8] border border-[#E6EBE8] rounded-xl overflow-hidden">
            {draft.sectionOrder.map((key, index) => {
              const isVisible = !draft.hiddenSections.includes(key);
              return (
                <li
                  key={key}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== index) {
                      handleMove(dragIndex, index);
                    }
                    setDragIndex(null);
                  }}
                  className="px-4 py-3 bg-white hover:bg-[#FAFBF9] flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GripVertical
                      className="w-4 h-4 text-[#8A9A93] cursor-grab shrink-0"
                      aria-hidden="true"
                    />
                    <label className="flex items-center gap-2.5 text-sm font-medium text-[#12201C] cursor-pointer select-none truncate">
                      <input
                        type="checkbox"
                        checked={isVisible}
                        onChange={() => handleToggleSection(key)}
                        className="w-4 h-4 rounded accent-[#0F5143]"
                      />
                      <span className={isVisible ? '' : 'text-[#8A9A93] line-through'}>
                        {SECTION_LABELS[key]}
                      </span>
                    </label>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      aria-label={`Đưa mục ${SECTION_LABELS[key]} lên`}
                      onClick={() => handleMove(index, index - 1)}
                      className="p-1.5 rounded text-[#52605A] hover:bg-[#EEF2EF] disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === draft.sectionOrder.length - 1}
                      aria-label={`Đưa mục ${SECTION_LABELS[key]} xuống`}
                      onClick={() => handleMove(index, index + 1)}
                      className="p-1.5 rounded text-[#52605A] hover:bg-[#EEF2EF] disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Right Column: Thông tin chung + Màu & logo */}
        <div className="lg:col-span-6 space-y-6">
          <section className="bg-white border border-[#E2E7E4] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#12201C]">Thông tin chung</h2>

            <form onSubmit={handleGeneralSubmit} className="space-y-4">
              <div>
                <label htmlFor="cfg-domain" className="block text-xs font-semibold text-[#33413B] mb-1.5">
                  Tên miền
                </label>
                <input
                  id="cfg-domain"
                  type="text"
                  value={draft.domain}
                  onChange={(e) => setDraft({ ...draft, domain: e.target.value })}
                  className="w-full h-10 px-3 text-sm font-mono-tabular bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg focus:outline-none focus:border-[#0F5143]"
                />
              </div>

              <div>
                <label htmlFor="cfg-seo-title" className="block text-xs font-semibold text-[#33413B] mb-1.5">
                  Tiêu đề trên Google
                </label>
                <input
                  id="cfg-seo-title"
                  type="text"
                  value={draft.seoTitle}
                  onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
                  className="w-full h-10 px-3 text-sm bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg focus:outline-none focus:border-[#0F5143]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cfg-hotline" className="block text-xs font-semibold text-[#33413B] mb-1.5">
                    Hotline hiển thị
                  </label>
                  <input
                    id="cfg-hotline"
                    type="text"
                    value={draft.hotline}
                    onChange={(e) => setDraft({ ...draft, hotline: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-mono-tabular bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg focus:outline-none focus:border-[#0F5143]"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-assignee" className="block text-xs font-semibold text-[#33413B] mb-1.5">
                    Khách đăng ký form sẽ giao cho
                  </label>
                  <select
                    id="cfg-assignee"
                    value={draft.defaultAssignee}
                    onChange={(e) => setDraft({ ...draft, defaultAssignee: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg focus:outline-none focus:border-[#0F5143]"
                  >
                    <option value="Nhân viên 1">Nhân viên 1</option>
                    <option value="Nhân viên 2">Nhân viên 2</option>
                    <option value="Nhân viên 3">Nhân viên 3</option>
                    <option value="Chưa giao">Chưa giao (phân bổ thủ công)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-semibold text-white rounded-lg"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Lưu thông tin chung
                </button>
              </div>
            </form>
          </section>

          <section className="bg-white border border-[#E2E7E4] rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#12201C]">Màu & thương hiệu</h2>
              <p className="text-xs text-[#52605A] mt-0.5">
                Chọn sắc thái chủ đạo áp dụng đồng thời cho website giới thiệu và cổng quản trị
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACCENT_THEMES.map((theme) => {
                const active = draft.accentTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => void commitConfig({ ...draft, accentTheme: theme.id })}
                    className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                      active
                        ? 'border-[#12201C] bg-[#FAFBF9]'
                        : 'border-[#E2E7E4] hover:border-[#B8C4BE]'
                    }`}
                  >
                    <span
                      className="w-8 h-8 rounded-lg shrink-0"
                      style={{ backgroundColor: theme.swatch }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#12201C] truncate">{theme.name}</p>
                      <p className="text-[11px] text-[#52605A] truncate">{theme.note}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
