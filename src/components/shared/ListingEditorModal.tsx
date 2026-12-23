import React, { useEffect, useState } from 'react';
import { ShieldCheck, Clock, X } from 'lucide-react';
import { PROJECT_IMAGES } from '../../data/projectData';
import type { ListingMutationPayload } from '../../services/store';
import type {
  ListingCategory,
  PropertyListing,
  SubdivisionId,
  UserRole,
} from '../../types/realEstate';
import { validateListingInput } from '../../utils/realEstateLogic';
import { useModalBehavior } from '../../hooks/useModalBehavior';

interface ListingEditorModalProps {
  isOpen: boolean;
  actorRole: UserRole;
  initialListing?: PropertyListing | null;
  onClose: () => void;
  onSave: (payload: ListingMutationPayload) => Promise<void> | void;
}

function getDefaultImageForSubdivision(sub: SubdivisionId): string {
  if (sub === 'A') return PROJECT_IMAGES.lakeVilla;
  if (sub === 'B') return PROJECT_IMAGES.forestOnsen;
  if (sub === 'C') return PROJECT_IMAGES.golfMansion;
  return PROJECT_IMAGES.vinwondersNight;
}

export function ListingEditorModal({
  isOpen,
  actorRole,
  initialListing,
  onClose,
  onSave,
}: ListingEditorModalProps) {
  const isEditing = Boolean(initialListing);

  const [category, setCategory] = useState<ListingCategory>('Chuyển nhượng');
  const [subdivision, setSubdivision] = useState<SubdivisionId>('A');
  const [unitCode, setUnitCode] = useState('A-018');
  const [priceLabel, setPriceLabel] = useState('Liên hệ');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [areaLabel, setAreaLabel] = useState('162 m² · 3 tầng');
  const [bedrooms, setBedrooms] = useState(4);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useModalBehavior(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (initialListing) {
      setCategory(initialListing.category);
      setSubdivision(initialListing.subdivision);
      setUnitCode(initialListing.unitCode);
      setPriceLabel(initialListing.priceLabel);
      setTitle(initialListing.title);
      setDescription(initialListing.description || '');
      setAreaLabel(initialListing.areaLabel || '162 m² · 3 tầng');
      setBedrooms(initialListing.bedrooms || 4);
    } else {
      setCategory('Chuyển nhượng');
      setSubdivision('A');
      setUnitCode('A-018');
      setPriceLabel('Liên hệ');
      setTitle('');
      setDescription('');
      setAreaLabel('162 m² · 3 tầng');
      setBedrooms(4);
    }
  }, [isOpen, initialListing]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateListingInput({
      title,
      unitCode,
      priceLabel,
      areaLabel,
      description,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await onSave({
        category,
        projectName: initialListing?.projectName || 'Vinhomes Mỹ Lâm',
        subdivision,
        unitCode: unitCode.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim(),
        priceLabel: priceLabel.trim(),
        areaLabel: areaLabel.trim() || '162 m² · 3 tầng',
        bedrooms,
        imageSrc:
          initialListing?.subdivision === subdivision && initialListing?.imageSrc
            ? initialListing.imageSrc
            : getDefaultImageForSubdivision(subdivision),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Chỉnh sửa bài viết đăng tin' : 'Đăng tin bất động sản mới'}
    >
      <div className="bg-white border border-[#E7E1CF] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl my-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#15241F]">
              {isEditing ? 'Chỉnh sửa bài viết đăng tin' : 'Đăng tin bất động sản mới'}
            </h3>
            <p className="text-xs text-[#6B766F] mt-0.5">
              {isEditing
                ? `Đang cập nhật bài viết mã căn ${initialListing?.unitCode}`
                : 'Tạo tin chuyển nhượng hoặc cho thuê tại Vinhomes Mỹ Lâm'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại đăng tin"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5A6760] hover:bg-[#F5F2E8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Role Approval Notice */}
        {actorRole === 'admin' ? (
          <div className="rounded-xl bg-[#EDF5F1] border border-[#CFE0D8] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#0E5B45]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isEditing
                ? 'Thay đổi của Quản trị viên sẽ được cập nhật trực tiếp cho bài viết này.'
                : 'Bài viết do Quản trị viên tạo sẽ được duyệt và hiển thị ngay lập tức.'}
            </span>
          </div>
        ) : (
          <div className="rounded-xl bg-[#FBF6E8] border border-[#E6D5A9] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#7D5817]">
            <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isEditing
                ? 'Bài viết sau khi chỉnh sửa sẽ chuyển về trạng thái "Chờ duyệt" để Quản trị viên kiểm duyệt lại trước khi hiển thị.'
                : 'Bài đăng mới của Đại lý / Đối tác sẽ gửi tới Quản trị viên phê duyệt trước khi hiển thị công khai.'}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="lst-editor-cat" className="block text-xs font-semibold text-[#15241F] mb-1">
                Loại tin
              </label>
              <select
                id="lst-editor-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ListingCategory)}
                className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl bg-white focus:outline-none focus:border-[#0E5B45]"
              >
                <option value="Chuyển nhượng">Chuyển nhượng</option>
                <option value="Cho thuê">Cho thuê</option>
              </select>
            </div>
            <div>
              <label htmlFor="lst-editor-sub" className="block text-xs font-semibold text-[#15241F] mb-1">
                Phân khu
              </label>
              <select
                id="lst-editor-sub"
                value={subdivision}
                onChange={(e) => setSubdivision(e.target.value as SubdivisionId)}
                className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl bg-white focus:outline-none focus:border-[#0E5B45]"
              >
                <option value="A">Phân khu A · Ven hồ</option>
                <option value="B">Phân khu B · Trong rừng</option>
                <option value="C">Phân khu C · Đồi & Golf</option>
                <option value="D">Phân khu D · Thương mại</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="lst-editor-code" className="block text-xs font-semibold text-[#15241F] mb-1">
                Mã căn
              </label>
              <input
                id="lst-editor-code"
                type="text"
                value={unitCode}
                onChange={(e) => setUnitCode(e.target.value.toUpperCase())}
                placeholder="Ví dụ: A-018"
                className="w-full h-10 px-3 text-sm font-mono-tabular border border-[#DDD6C3] rounded-xl focus:outline-none focus:border-[#0E5B45]"
              />
              {errors.unitCode && (
                <p role="alert" className="text-[11px] text-[#B91C1C] mt-1">
                  {errors.unitCode}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="lst-editor-price" className="block text-xs font-semibold text-[#15241F] mb-1">
                Mức giá
              </label>
              <input
                id="lst-editor-price"
                type="text"
                value={priceLabel}
                onChange={(e) => setPriceLabel(e.target.value)}
                placeholder="Ví dụ: 18,5 tỷ hoặc Liên hệ"
                className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl focus:outline-none focus:border-[#0E5B45]"
              />
              {errors.priceLabel && (
                <p role="alert" className="text-[11px] text-[#B91C1C] mt-1">
                  {errors.priceLabel}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="lst-editor-title" className="block text-xs font-semibold text-[#15241F] mb-1">
              Tiêu đề bài viết
            </label>
            <input
              id="lst-editor-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Biệt thự song lập view hồ khoáng nóng Phân khu A"
              className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl focus:outline-none focus:border-[#0E5B45]"
            />
            {errors.title && (
              <p role="alert" className="text-[11px] text-[#B91C1C] mt-1">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="lst-editor-area" className="block text-xs font-semibold text-[#15241F] mb-1">
                Diện tích / kết cấu
              </label>
              <input
                id="lst-editor-area"
                type="text"
                value={areaLabel}
                onChange={(e) => setAreaLabel(e.target.value)}
                placeholder="162 m² · 3 tầng"
                className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl focus:outline-none focus:border-[#0E5B45]"
              />
              {errors.areaLabel && (
                <p role="alert" className="text-[11px] text-[#B91C1C] mt-1">
                  {errors.areaLabel}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="lst-editor-beds" className="block text-xs font-semibold text-[#15241F] mb-1">
                Số phòng ngủ
              </label>
              <select
                id="lst-editor-beds"
                value={bedrooms}
                onChange={(e) => setBedrooms(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl bg-white focus:outline-none focus:border-[#0E5B45]"
              >
                <option value={2}>2 PN</option>
                <option value={3}>3 PN</option>
                <option value={4}>4 PN</option>
                <option value={5}>5 PN</option>
                <option value={6}>6 PN</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="lst-editor-desc" className="block text-xs font-semibold text-[#15241F] mb-1">
              Nội dung chi tiết bài viết
            </label>
            <textarea
              id="lst-editor-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả lợi thế vị trí, hướng view, pháp lý, ưu đãi thanh toán hoặc nội thất bàn giao..."
              className="w-full p-3 text-sm border border-[#DDD6C3] rounded-xl focus:outline-none focus:border-[#0E5B45] resize-none"
            />
            {errors.description && (
              <p role="alert" className="text-[11px] text-[#B91C1C] mt-1">
                {errors.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 text-xs font-semibold text-[#5A6760] hover:bg-[#F5F2E8] rounded-xl cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] disabled:opacity-60 rounded-xl cursor-pointer"
            >
              {saving
                ? 'Đang lưu...'
                : isEditing
                  ? actorRole === 'admin'
                    ? 'Lưu thay đổi'
                    : 'Lưu & gửi duyệt lại'
                  : actorRole === 'admin'
                    ? 'Đăng & xuất bản ngay'
                    : 'Gửi Admin duyệt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
