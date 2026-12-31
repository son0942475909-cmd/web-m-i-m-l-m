import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  CloudUpload,
  ExternalLink,
  FileText,
  Home,
  Laptop,
  LogOut,
  MessageSquarePlus,
  Moon,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  Shield,
  Smartphone,
  Sparkles,
  Sun,
  SunMoon,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { GALLERY_PHOTOS, PROJECT_IMAGES } from '../../data/projectData';
import type {
  ListingApprovalStatus,
  ListingCategory,
  NewsArticle,
  NotificationCategory,
  PropertyListing,
  SubdivisionId,
  WorkspaceThemeMode,
} from '../../types/realEstate';
import { useSpringTown, type ListingMutationPayload } from '../../services/store';
import { filterListings } from '../../utils/realEstateLogic';
import { ListingEditorModal } from '../shared/ListingEditorModal';

/* ============================================================================
 * 1. CHAT NỘI BỘ (Screenshot #4)
 * ========================================================================== */
export function StaffChatView() {
  const { staff, chatMessages, sendChatMessage } = useSpringTown();
  const [search, setSearch] = useState('');
  const [selectedPeerId, setSelectedPeerId] = useState<string>(staff[1]?.id ?? staff[0]?.id ?? '');
  const [draft, setDraft] = useState('');

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter(
      (s) => s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q),
    );
  }, [staff, search]);

  const activePeer = staff.find((s) => s.id === selectedPeerId) ?? staff[0];
  const threadMessages = useMemo(
    () => chatMessages.filter((m) => m.peerId === activePeer?.id),
    [chatMessages, activePeer?.id],
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activePeer) return;
    sendChatMessage(activePeer.id, draft);
    setDraft('');
  };

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Search bar */}
      <div className="relative">
        <Search
          className="w-4 h-4 text-[#6B766F] absolute left-4 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm người, nhóm kinh doanh..."
          className="w-full h-11 pl-11 pr-4 text-sm bg-white border border-[#E7E1CF] rounded-full shadow-[0_1px_2px_rgba(18,32,28,0.04)] focus:outline-none focus:border-[#0E5B45]"
        />
      </div>

      {/* Horizontal colleagues strip */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs text-[#5A6760]">
          <span className="font-semibold text-[#15241F]">Đội ngũ đang hoạt động</span>
          <span>{filteredStaff.length} đồng nghiệp · chạm để nhắn</span>
        </div>
        <div className="flex items-center gap-4 overflow-x-auto pb-1">
          {filteredStaff.map((member) => {
            const active = activePeer?.id === member.id;
            const initials = member.name
              .split(/\s+/)
              .slice(-2)
              .map((p) => p[0])
              .join('')
              .toUpperCase();
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => setSelectedPeerId(member.id)}
                className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
              >
                <span
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#0E5B45] text-white ring-2 ring-offset-2 ring-[#C9A45C]'
                      : 'bg-[#E5E0D0] text-[#2A3832] group-hover:bg-[#D7D0BC]'
                  }`}
                >
                  {initials}
                </span>
                <span
                  className={`text-xs max-w-[76px] truncate ${
                    active ? 'font-bold text-[#0E5B45]' : 'text-[#4B5852]'
                  }`}
                >
                  {member.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Conversation Thread */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(18,32,28,0.04)] flex flex-col min-h-[420px]">
        <div className="px-5 py-3.5 border-b border-[#EFEAD9] bg-[#FAF8F2] flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-[#15241F]">{activePeer?.name}</p>
            <p className="text-xs text-[#6B766F]">
              {activePeer?.role} · {activePeer?.email}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#0E5B45]">
            {threadMessages.length} tin nhắn
          </span>
        </div>

        <div className="flex-1 p-5 space-y-3.5 overflow-y-auto max-h-[360px]">
          {threadMessages.length === 0 ? (
            <div className="h-full py-12 text-center space-y-3">
              <p className="text-sm text-[#6B766F]">
                Chưa có cuộc trò chuyện nào với {activePeer?.name}.
              </p>
              <button
                type="button"
                onClick={() =>
                  sendChatMessage(
                    activePeer.id,
                    `Chào ${activePeer.name}, mình trao đổi nhanh về quỹ căn Vinhomes Mỹ Lâm nhé!`,
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                Nhắn tin cho đồng nghiệp
              </button>
            </div>
          ) : (
            threadMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.isMine
                      ? 'bg-[#0E5B45] text-white'
                      : 'bg-[#F5F2E8] text-[#15241F] border border-[#E8E2D0]'
                  }`}
                >
                  {msg.content}
                </div>
                <span className="text-[11px] text-[#7A847E] mt-1 font-mono-tabular">
                  {msg.senderName} · {msg.timeLabel}
                </span>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSend}
          className="p-3.5 border-t border-[#EFEAD9] bg-[#FAF8F2] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Nhắn cho ${activePeer?.name || 'đồng nghiệp'}...`}
            className="flex-1 h-10 px-4 text-sm bg-white border border-[#DDD6C3] rounded-xl focus:outline-none focus:border-[#0E5B45]"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="h-10 px-4 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] disabled:opacity-50 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            Gửi
          </button>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. NỘI DUNG & TIN TỨC THỊ TRƯỜNG (Screenshot #6)
 * ========================================================================== */
export function StaffContentView() {
  const { news, addNewsArticle, updateNewsArticle, toggleNewsPublished, setAdminTab } = useSpringTown();
  const [filter, setFilter] = useState<'Mới nhất' | 'Tin tức' | 'Dự án' | 'Video' | 'Hoạt động'>(
    'Mới nhất',
  );
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState('Hạ tầng');

  const thumbnails = [
    PROJECT_IMAGES.heroHotel,
    PROJECT_IMAGES.lakeVilla,
    PROJECT_IMAGES.forestOnsen,
    PROJECT_IMAGES.golfMansion,
    PROJECT_IMAGES.vinwondersNight,
  ];

  const featured = news[0];
  const restNews = news.slice(1);

  const openCreateArticle = () => {
    setEditingArticle(null);
    setTitle('');
    setSummary('');
    setCategory('Hạ tầng');
    setComposerOpen(true);
  };

  const openEditArticle = (article: NewsArticle) => {
    setEditingArticle(article);
    setTitle(article.title);
    setSummary(article.summary);
    setCategory(article.category);
    setComposerOpen(true);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4 || summary.trim().length < 10) return;
    if (editingArticle) {
      await updateNewsArticle(editingArticle.id, {
        title: title.trim(),
        summary: summary.trim(),
        category,
      });
    } else {
      await addNewsArticle({
        title: title.trim(),
        summary: summary.trim(),
        category,
        dateLabel: new Date().toLocaleDateString('vi-VN'),
        published: true,
      });
    }
    setTitle('');
    setSummary('');
    setEditingArticle(null);
    setComposerOpen(false);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['Mới nhất', 'Tin tức', 'Dự án', 'Video', 'Hoạt động'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => tab === 'Video' ? setAdminTab('media') : setFilter(tab)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab
                  ? 'bg-[#0E5B45] text-white'
                  : 'bg-[#EBE5D5] text-[#4B5852] hover:text-[#15241F]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreateArticle}
          className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Đăng tin mới
        </button>
      </div>

      {composerOpen && (
        <form
          onSubmit={handlePublish}
          className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-3 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#15241F]">
              {editingArticle ? 'Chỉnh sửa bài viết cũ' : 'Tạo bài viết tin tức mới'}
            </p>
            <button
              type="button"
              onClick={() => {
                setComposerOpen(false);
                setEditingArticle(null);
              }}
              className="text-xs text-[#6B766F] hover:text-[#15241F] cursor-pointer"
            >
              Đóng
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề bài viết..."
              className="md:col-span-3 h-10 px-3.5 text-sm border border-[#DDD6C3] rounded-xl"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl bg-white"
            >
              <option value="Hạ tầng">Hạ tầng</option>
              <option value="Quy hoạch">Quy hoạch</option>
              <option value="Nghỉ dưỡng">Nghỉ dưỡng</option>
              <option value="Chính sách">Chính sách</option>
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Tóm tắt nội dung chính (tối thiểu 10 ký tự)..."
              className="flex-1 h-10 px-3.5 text-sm border border-[#DDD6C3] rounded-xl"
            />
            <button
              type="submit"
              className="h-10 px-5 text-xs font-semibold text-white bg-[#0E5B45] rounded-xl shrink-0 cursor-pointer"
            >
              {editingArticle ? 'Lưu cập nhật' : 'Xuất bản'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-9 space-y-6">
          {/* Featured Article Hero Card */}
          {featured && (
            <article className="bg-white border border-[#E7E1CF] rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
              <div className="md:col-span-6 aspect-[16/10] md:aspect-auto bg-[#162721]">
                <img
                  src={thumbnails[0]}
                  alt={featured.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="md:col-span-6 p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#9C7840]">{featured.category}</p>
                  <h2 className="font-display text-2xl font-bold text-[#15241F] leading-snug">
                    {featured.title}
                  </h2>
                  <p className="text-sm text-[#5A6760] leading-relaxed">{featured.summary}</p>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#6B766F]">
                  <span className="font-mono-tabular">{featured.dateLabel}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openEditArticle(featured)}
                      className="inline-flex items-center gap-1 font-semibold text-[#3D4B45] hover:text-[#0E5B45] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Sửa bài
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleNewsPublished(featured.id)}
                      className="font-semibold text-[#0E5B45] hover:underline cursor-pointer"
                    >
                      {featured.published ? 'Đang hiển thị trên Web' : 'Đang ẩn'}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Grid of Articles / Gallery */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {restNews.map((item, idx) => (
              <article
                key={item.id}
                className="bg-white border border-[#E7E1CF] rounded-2xl overflow-hidden flex flex-col shadow-[0_1px_2px_rgba(18,32,28,0.04)]"
              >
                <div className="aspect-[16/10] bg-[#162721]">
                  <img
                    src={thumbnails[(idx + 1) % thumbnails.length]}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#9C7840]">{item.category}</p>
                    <h3 className="text-sm font-bold text-[#15241F] leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#5A6760] line-clamp-2">{item.summary}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B766F]">
                    <span className="font-mono-tabular">{item.dateLabel}</span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => openEditArticle(item)}
                        className="font-semibold text-[#3D4B45] hover:text-[#0E5B45] cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleNewsPublished(item.id)}
                        className="font-semibold text-[#0E5B45] cursor-pointer"
                      >
                        {item.published ? 'Hiện web' : 'Đang ẩn'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Right Editorial Sidebar */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="border-t-2 border-[#15241F] pt-3 space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-[#15241F]">ĐƯỢC YÊU THÍCH</h3>
            <div className="divide-y divide-[#E7E1CF]">
              {GALLERY_PHOTOS.slice(0, 4).map((photo, idx) => (
                <div key={photo.id} className="py-2.5 flex items-start gap-3">
                  <span className="font-display text-lg font-bold text-[#9C7840] tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#15241F] leading-snug">
                      {photo.title}
                    </p>
                    <p className="text-[11px] text-[#6B766F] mt-0.5">{photo.category}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. ĐĂNG TIN CHUYỂN NHƯỢNG & CHO THUÊ + KIỂM DUYỆT ADMIN (Screenshot #16)
 * ========================================================================== */
const APPROVAL_BADGE_STYLES: Record<ListingApprovalStatus, string> = {
  'Chờ duyệt': 'bg-[#FEF3C7] text-[#92400E] border border-[#F5D688]',
  'Đã duyệt': 'bg-[#E6F4EE] text-[#0E5B45] border border-[#BFE0D0]',
  'Từ chối': 'bg-[#FEE2E2] text-[#B91C1C] border border-[#F5B5B5]',
};

export function StaffListingsView() {
  const {
    listings,
    currentProfile,
    user,
    addListing,
    updateListing,
    moderateListing,
    deleteListing,
    pagination,
    loadMoreCollection,
  } = useSpringTown();

  const [category, setCategory] = useState<ListingCategory | 'Tất cả'>('Tất cả');
  const [approvalFilter, setApprovalFilter] = useState<ListingApprovalStatus | 'Tất cả'>('Tất cả');
  const [onlyMine, setOnlyMine] = useState(false);
  const [subdivision, setSubdivision] = useState<SubdivisionId | 'Tất cả'>('Tất cả');
  const [bedrooms, setBedrooms] = useState<string>('Tất cả');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<PropertyListing | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const currentUid = currentProfile?.uid || user?.uid || 'admin-demo';
  const transferCount = listings.filter((l) => l.category === 'Chuyển nhượng').length;
  const rentalCount = listings.filter((l) => l.category === 'Cho thuê').length;
  const pendingCount = listings.filter((l) => l.approvalStatus === 'Chờ duyệt').length;
  const approvedCount = listings.filter((l) => l.approvalStatus === 'Đã duyệt').length;
  const rejectedCount = listings.filter((l) => l.approvalStatus === 'Từ chối').length;
  const mineCount = listings.filter((l) => l.authorUid === currentUid || l.isMine).length;

  const filtered = useMemo(
    () =>
      filterListings(listings, {
        category,
        onlyMine,
        subdivision,
        bedrooms,
        approvalStatus: approvalFilter,
        ownerUid: currentUid,
      }),
    [listings, category, onlyMine, subdivision, bedrooms, approvalFilter, currentUid],
  );

  const handleOpenCreate = () => {
    setEditingListing(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (item: PropertyListing) => {
    setEditingListing(item);
    setEditorOpen(true);
  };

  const handleSaveListing = async (payload: ListingMutationPayload) => {
    if (editingListing) {
      await updateListing(editingListing.id, payload);
      setFeedbackBanner(`Đã cập nhật bài viết mã căn ${payload.unitCode}.`);
    } else {
      await addListing(payload);
      setFeedbackBanner(`Đã đăng bài viết mới mã căn ${payload.unitCode} và duyệt hiển thị ngay.`);
    }
  };

  const handleApprove = async (item: PropertyListing) => {
    await moderateListing(item.id, 'Đã duyệt', 'Đã kiểm duyệt và cho phép hiển thị.');
    setRejectingId(null);
    setFeedbackBanner(`Đã duyệt bài đăng ${item.unitCode} của ${item.authorName}.`);
  };

  const handleConfirmReject = async (item: PropertyListing) => {
    const reason =
      rejectReason.trim() || 'Cần bổ sung thêm thông tin pháp lý, diện tích hoặc mức giá rõ hơn.';
    await moderateListing(item.id, 'Từ chối', reason);
    setRejectingId(null);
    setRejectReason('');
    setFeedbackBanner(`Đã từ chối bài đăng ${item.unitCode} và gửi phản hồi cho đối tác.`);
  };

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Top Action Row: Create + Pending Queue + My Listings */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={handleOpenCreate}
          className="h-12 px-5 rounded-2xl bg-[#0B3B2D] hover:bg-[#0E4A39] text-white text-sm font-semibold flex items-center gap-3 transition-colors cursor-pointer"
        >
          <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
            <Plus className="w-4 h-4" aria-hidden="true" />
          </span>
          Đăng tin mới
        </button>

        <button
          type="button"
          onClick={() => {
            setOnlyMine(false);
            setApprovalFilter((prev) => (prev === 'Chờ duyệt' ? 'Tất cả' : 'Chờ duyệt'));
          }}
          className={`h-12 px-5 rounded-2xl border text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
            approvalFilter === 'Chờ duyệt'
              ? 'bg-[#FBF6E8] border-[#C9A45C] text-[#7D5817]'
              : 'bg-white border-[#E7E1CF] text-[#15241F] hover:bg-[#FAF8F2]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
            Chờ Admin duyệt
          </span>
          <span className="font-mono-tabular text-xs px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E]">
            {pendingCount} bài
          </span>
        </button>

        <button
          type="button"
          onClick={() => setOnlyMine((v) => !v)}
          className={`h-12 px-5 rounded-2xl border text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
            onlyMine
              ? 'bg-[#EDF5F1] border-[#0E5B45] text-[#0E5B45]'
              : 'bg-white border-[#E7E1CF] text-[#15241F] hover:bg-[#FAF8F2]'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
            Tin của tôi
          </span>
          <span className="font-mono-tabular text-xs">{mineCount} tin</span>
        </button>
      </div>

      {feedbackBanner && (
        <div
          role="status"
          className="rounded-xl bg-[#EDF5F1] border border-[#CFE0D8] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#0E5B45]"
        >
          <span className="font-medium">{feedbackBanner}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Đóng thông báo"
            className="text-[#0E5B45] hover:opacity-70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Category & Approval Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center bg-[#EBE5D5] p-1 rounded-xl">
          {(
            [
              { id: 'Tất cả' as const, label: 'Tất cả', count: listings.length },
              { id: 'Chuyển nhượng' as const, label: 'Chuyển nhượng', count: transferCount },
              { id: 'Cho thuê' as const, label: 'Cho thuê', count: rentalCount },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                category === tab.id
                  ? 'bg-white text-[#15241F] shadow-xs'
                  : 'text-[#5A6760] hover:text-[#15241F]'
              }`}
            >
              {tab.label} <span className="font-mono-tabular ml-1">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'Tất cả' as const, label: 'Mọi trạng thái', count: listings.length },
              { id: 'Chờ duyệt' as const, label: 'Chờ duyệt', count: pendingCount },
              { id: 'Đã duyệt' as const, label: 'Đã duyệt', count: approvedCount },
              { id: 'Từ chối' as const, label: 'Từ chối', count: rejectedCount },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setApprovalFilter(st.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                approvalFilter === st.id
                  ? 'bg-[#0E5B45] text-white'
                  : 'bg-white border border-[#E2DBC8] text-[#4B5852] hover:bg-[#FAF8F2]'
              }`}
            >
              {st.label} <span className="font-mono-tabular ml-1">{st.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Subdivision selector cards */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-[#15241F]">Chọn phân khu</p>
        <div className="flex flex-wrap gap-2.5">
          {(['Tất cả', 'A', 'B', 'C', 'D'] as const).map((zone) => {
            const count = listings.filter(
              (l) =>
                (category === 'Tất cả' || l.category === category) &&
                (zone === 'Tất cả' || l.subdivision === zone),
            ).length;
            const active = subdivision === zone;
            return (
              <button
                key={zone}
                type="button"
                onClick={() => setSubdivision(zone)}
                className={`px-4 py-2.5 rounded-xl border text-left transition-colors cursor-pointer min-w-[112px] ${
                  active
                    ? 'bg-[#FAF5E6] border-[#C9A45C] text-[#15241F]'
                    : 'bg-white border-[#E7E1CF] text-[#4B5852] hover:bg-[#FAF8F2]'
                }`}
              >
                <p className="text-xs font-bold">
                  {zone === 'Tất cả' ? 'Tất cả phân khu' : `Phân khu ${zone}`}
                </p>
                <p className="text-[11px] text-[#6B766F] font-mono-tabular mt-0.5">{count} tin</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold text-[#15241F]">
          {category} · {subdivision === 'Tất cả' ? 'Tất cả phân khu' : `Phân khu ${subdivision}`} ·{' '}
          {approvalFilter === 'Tất cả' ? 'Mọi trạng thái duyệt' : approvalFilter}{' '}
          <span className="font-mono-tabular text-[#6B766F]">({filtered.length} bài)</span>
        </p>
        <div className="flex items-center gap-2">
          <select
            aria-label="Lọc số phòng ngủ"
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
            className="h-9 px-3 text-xs font-medium bg-white border border-[#E2DBC8] rounded-xl"
          >
            <option value="Tất cả">Tất cả số PN</option>
            <option value="3">3 phòng ngủ</option>
            <option value="4">4 phòng ngủ</option>
            <option value="5">5 phòng ngủ</option>
          </select>
        </div>
      </div>

      {/* Listings Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F59E0B] text-white flex items-center justify-center mx-auto">
            <Home className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-[#15241F]">Chưa có bài viết phù hợp</p>
          <p className="text-xs text-[#6B766F]">
            Thử đổi bộ lọc trạng thái duyệt, chọn phân khu khác hoặc đăng tin mới ngay bây giờ.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#E7E1CF] rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_1px_2px_rgba(18,32,28,0.04)]"
            >
              <div>
                {item.imageSrc && (
                  <div className="aspect-[16/9] bg-[#162721] relative">
                    <img
                      src={item.imageSrc}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full ${APPROVAL_BADGE_STYLES[item.approvalStatus]}`}
                    >
                      {item.approvalStatus}
                    </span>
                    <span className="absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#12201C]/80 text-white">
                      {item.category}
                    </span>
                  </div>
                )}

                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-tabular font-bold text-[#0E5B45]">
                      {item.unitCode} · Phân khu {item.subdivision}
                    </span>
                    <span className="text-[#6B766F] text-[11px]">
                      {item.updatedLabel ? `${item.createdLabel} · ${item.updatedLabel}` : item.createdLabel}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#15241F] leading-snug">{item.title}</h3>

                  {item.description && (
                    <p className="text-xs text-[#5A6760] leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5A6760]">
                    <span>
                      {item.areaLabel} · {item.bedrooms} PN
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#15241F]">
                      <Building2 className="w-3 h-3 text-[#9C7840]" aria-hidden="true" />
                      {item.authorRole === 'partner' ? 'Đại lý / Đối tác' : 'Quản trị viên'}:{' '}
                      {item.authorName}
                      {item.agencyName ? ` (${item.agencyName})` : ''}
                    </span>
                  </div>

                  <p className="font-mono-tabular text-sm font-bold text-[#0E5B45] pt-0.5">
                    {item.priceLabel}
                  </p>

                  {item.reviewNote && (
                    <p
                      className={`text-[11px] px-3 py-2 rounded-xl ${
                        item.approvalStatus === 'Từ chối'
                          ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'
                          : 'bg-[#F5F2E8] text-[#4B5852]'
                      }`}
                    >
                      <strong>Ghi chú duyệt:</strong> {item.reviewNote}
                    </p>
                  )}

                  {/* Inline Rejection Reason Input */}
                  {rejectingId === item.id && (
                    <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2">
                      <label
                        htmlFor={`reject-reason-${item.id}`}
                        className="block text-[11px] font-semibold text-[#991B1B]"
                      >
                        Lý do từ chối (gửi về Đại lý / Đối tác để chỉnh sửa):
                      </label>
                      <input
                        id={`reject-reason-${item.id}`}
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Ví dụ: Cần ghi rõ diện tích đất và tình trạng pháp lý..."
                        className="w-full h-9 px-3 text-xs bg-white border border-[#FCA5A5] rounded-lg focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason('');
                          }}
                          className="px-3 py-1.5 text-[11px] font-semibold text-[#5A6760] hover:bg-white rounded-lg cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleConfirmReject(item)}
                          className="px-3 py-1.5 text-[11px] font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg cursor-pointer"
                        >
                          Xác nhận từ chối
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Action Footer: Edit + Approve + Reject + Delete */}
              <div className="px-4 py-3 border-t border-[#F0ECE0] bg-[#FAF8F2] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Chỉnh sửa bài ${item.unitCode}`}
                    onClick={() => handleOpenEdit(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#15241F] bg-white border border-[#DDD6C3] hover:border-[#0E5B45] hover:text-[#0E5B45] rounded-lg transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    Chỉnh sửa
                  </button>

                  {item.approvalStatus !== 'Đã duyệt' && (
                    <button
                      type="button"
                      aria-label={`Duyệt bài ${item.unitCode}`}
                      onClick={() => void handleApprove(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-lg transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Duyệt bài
                    </button>
                  )}

                  {item.approvalStatus !== 'Từ chối' && (
                    <button
                      type="button"
                      aria-label={`Từ chối bài ${item.unitCode}`}
                      onClick={() => {
                        setRejectingId((prev) => (prev === item.id ? null : item.id));
                        setRejectReason(item.reviewNote || '');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] bg-white border border-[#F5B5B5] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Từ chối
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  aria-label={`Xóa bài ${item.unitCode}`}
                  onClick={() => void deleteListing(item.id)}
                  className="p-1.5 text-[#7A847E] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {pagination.listings.hasMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={pagination.listings.loading}
            onClick={() => void loadMoreCollection('listings')}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-[#DDD6C3] bg-white text-[#0E5B45] hover:bg-[#EDF5F1] disabled:opacity-60 cursor-pointer"
          >
            {pagination.listings.loading ? 'Đang tải...' : 'Tải thêm tin đăng'}
          </button>
        </div>
      )}

      {/* Shared Create / Edit Listing Modal */}
      <ListingEditorModal
        isOpen={editorOpen}
        actorRole="admin"
        initialListing={editingListing}
        onClose={() => {
          setEditorOpen(false);
          setEditingListing(null);
        }}
        onSave={handleSaveListing}
      />
    </div>
  );
}

/* ============================================================================
 * 4. TRUNG TÂM THÔNG BÁO (Screenshot #1 / #17)
 * ========================================================================== */
export function StaffNotificationsView() {
  const { notifications, markNotificationRead, markAllNotificationsRead, setAdminTab } =
    useSpringTown();

  const [filter, setFilter] = useState<'Tất cả' | 'Chưa đọc' | NotificationCategory>('Tất cả');
  const [pushEnabled, setPushEnabled] = useState(false);
  const [tipDismissed, setTipDismissed] = useState(false);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'Tất cả') return true;
      if (filter === 'Chưa đọc') return !n.read;
      return n.category === filter;
    });
  }, [notifications, filter]);

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Push Notification Opt-in Card */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <div className="flex items-center gap-2 text-sm font-bold text-[#15241F]">
          <Bell className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
          Nhận thông báo trên thiết bị
        </div>
        <p className="text-xs text-[#5A6760]">
          Báo ngay khi có khách mới, được giao khách hoặc đối tác gửi hồ sơ giữ chỗ.
        </p>
        <button
          type="button"
          onClick={() => setPushEnabled((v) => !v)}
          className={`w-full h-11 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            pushEnabled
              ? 'bg-[#EDF5F1] text-[#0E5B45] border border-[#CFE0D8]'
              : 'bg-[#0E5B45] hover:bg-[#0A4937] text-white'
          }`}
        >
          {pushEnabled ? 'Đã bật thông báo tức thời' : 'Bật thông báo'}
        </button>
      </div>

      {/* Category Filter Bar + Mark All Read */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              'Tất cả',
              'Chưa đọc',
              'Khách sắp mất (AI)',
              'Báo cáo sáng (AI)',
              'Giao dịch',
              'Bảo mật tài khoản',
            ] as const
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                filter === cat
                  ? 'bg-[#0E5B45] text-white'
                  : 'bg-[#EBE5D5] text-[#4B5852] hover:text-[#15241F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E5B45] hover:underline cursor-pointer"
        >
          <CheckCheck className="w-4 h-4" aria-hidden="true" />
          Đọc tất cả
        </button>
      </div>

      {/* Nhật ký chăm sóc row */}
      <button
        type="button"
        onClick={() => setAdminTab('customers')}
        className="w-full text-left bg-white border border-[#E7E1CF] hover:border-[#0E5B45]/40 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)] cursor-pointer"
      >
        <div className="flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#15241F]">Nhật ký chăm sóc</p>
            <p className="text-xs text-[#6B766F]">Mọi ghi chú, cập nhật của đội ngũ kinh doanh</p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#6B766F]" aria-hidden="true" />
      </button>

      {/* Tip + Notification Feed Card */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-4 space-y-3 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        {!tipDismissed && (
          <div className="rounded-xl border border-dashed border-[#C9A45C] bg-[#FBF7EB] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#3D4B45]">
              <strong>Mẹo:</strong> bấm vào từng dòng thông báo để đánh dấu đã đọc và mở thẳng mục cần xử lý.
            </p>
            <button
              type="button"
              onClick={() => setTipDismissed(true)}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#B58D42] hover:bg-[#9C7835] rounded-lg cursor-pointer shrink-0"
            >
              Đã hiểu
            </button>
          </div>
        )}

        <div className="divide-y divide-[#F0ECE0]">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#6B766F]">
              Không có thông báo nào trong mục này.
            </p>
          ) : (
            filtered.map((noti) => (
              <button
                key={noti.id}
                type="button"
                onClick={() => {
                  markNotificationRead(noti.id);
                  if (noti.targetTab) setAdminTab(noti.targetTab);
                }}
                className="w-full text-left py-3.5 px-2 -mx-2 rounded-xl hover:bg-[#FAF8F2] flex items-start justify-between gap-3.5 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 mt-0.5 ${
                      noti.category === 'Báo cáo sáng (AI)'
                        ? 'bg-[#A855F7]'
                        : noti.category === 'Khách sắp mất (AI)'
                          ? 'bg-[#F59E0B]'
                          : noti.category === 'Giao dịch'
                            ? 'bg-[#0E5B45]'
                            : 'bg-[#6366F1]'
                    }`}
                  >
                    {noti.category.includes('AI') ? (
                      <Sparkles className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Shield className="w-5 h-5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm leading-snug ${
                        noti.read ? 'font-medium text-[#4B5852]' : 'font-bold text-[#15241F]'
                      }`}
                    >
                      {noti.title}
                    </p>
                    <p className="text-xs text-[#5A6760] mt-0.5">{noti.description}</p>
                    <p className="text-[11px] text-[#7A847E] mt-1">
                      {noti.category} · {noti.timeLabel}
                    </p>
                  </div>
                </div>
                {!noti.read && (
                  <span className="text-[11px] font-semibold text-[#2563EB] shrink-0 mt-1">
                    Mới
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. TÀI KHOẢN & BẢO MẬT (Screenshots #7, #8, #9, #10)
 * ========================================================================== */
export function StaffAccountView() {
  const {
    user,
    currentProfile,
    isCloudAdmin,
    workspaceTheme,
    setWorkspaceTheme,
    signInWithGoogle,
    seedDemoToCloud,
    navigate,
    logout,
    setAdminTab,
  } = useSpringTown();

  const [subTab, setSubTab] = useState<'profile' | 'security' | 'notifications' | 'app'>('security');
  // Personal/financial fields are kept in memory only (never written to localStorage —
  // see BAO-MAT.md). No fake pre-filled values.
  const [birthday, setBirthday] = useState('');
  const [birthdaySaved, setBirthdaySaved] = useState(false);
  const [commissionBank, setCommissionBank] = useState('');
  const [commissionSaved, setCommissionSaved] = useState(false);
  // Device permissions reflect the real browser permission state.
  const [permNoti, setPermNoti] = useState<boolean>(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted',
  );
  const [permCamera, setPermCamera] = useState(false);
  const [permMsg, setPermMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const query = navigator.permissions?.query?.bind(navigator.permissions);
    if (!query) return;
    query({ name: 'camera' as PermissionName })
      .then((status) => {
        if (!cancelled) setPermCamera(status.state === 'granted');
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const requestNotificationPermission = async () => {
    if (typeof Notification === 'undefined') {
      setPermMsg('Trình duyệt này không hỗ trợ thông báo đẩy.');
      return;
    }
    if (Notification.permission === 'denied') {
      setPermMsg('Thông báo đang bị chặn — mở cài đặt trang của trình duyệt để cho phép lại.');
      return;
    }
    const result = await Notification.requestPermission();
    setPermNoti(result === 'granted');
    setPermMsg(result === 'granted' ? 'Đã bật thông báo trên thiết bị này.' : 'Chưa cấp quyền thông báo.');
  };

  const requestCameraPermission = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermMsg('Thiết bị/trình duyệt này không hỗ trợ camera.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setPermCamera(true);
      setPermMsg('Đã cấp quyền camera.');
    } catch {
      setPermCamera(false);
      setPermMsg('Chưa cấp quyền camera (bị từ chối hoặc không có thiết bị).');
    }
  };
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const displayName = currentProfile?.displayName || user?.displayName || 'Quản lý dự án';
  const email = currentProfile?.email || user?.email || 'son0942475909@gmail.com';

  const themeOptions: { id: WorkspaceThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'auto', label: 'Tự động theo giờ', icon: SunMoon },
    { id: 'system', label: 'Theo thiết bị', icon: Smartphone },
    { id: 'light', label: 'Luôn sáng', icon: Sun },
    { id: 'dark', label: 'Luôn tối', icon: Moon },
  ];

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Top 4 Category Tiles */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-4 flex items-center gap-6 shadow-[0_1px_2px_rgba(18,32,28,0.04)] overflow-x-auto">
        {[
          { id: 'profile' as const, label: 'Hồ sơ', icon: User, bg: '#2563EB' },
          { id: 'security' as const, label: 'Bảo mật', icon: Shield, bg: '#4B5563' },
          { id: 'notifications' as const, label: 'Thông báo', icon: Bell, bg: '#EF4444' },
          { id: 'app' as const, label: 'Ứng dụng', icon: Smartphone, bg: '#22C55E' },
        ].map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'notifications') {
                  setAdminTab('notifications');
                } else {
                  setSubTab(item.id);
                }
              }}
              className="flex flex-col items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span
                className={`w-12 h-12 rounded-2xl text-white flex items-center justify-center ${
                  active ? 'ring-2 ring-offset-2 ring-[#0E5B45]' : ''
                }`}
                style={{ backgroundColor: item.bg }}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span
                className={`text-xs ${
                  active ? 'font-bold text-[#0E5B45]' : 'font-medium text-[#4B5852]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Identity Card */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 flex items-center gap-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <div className="w-14 h-14 rounded-full bg-[#0E5B45] text-white font-bold text-base flex items-center justify-center shrink-0">
          {displayName
            .split(/\s+/)
            .slice(0, 2)
            .map((p) => p[0])
            .join('')
            .toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="text-base font-bold text-[#15241F]">{displayName}</p>
          <p className="text-xs text-[#0E5B45] font-semibold">
            {isCloudAdmin ? 'Quản lý · Xác thực Google Cloud' : 'Quản lý · Chế độ xem thử'}
          </p>
          <p className="text-xs font-mono-tabular text-[#6B766F] mt-0.5">{email}</p>
        </div>
      </div>

      {/* Hồ sơ đối chiếu nhận hoa hồng */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <div>
          <p className="text-sm font-bold text-[#15241F]">Hồ sơ đối chiếu nhận hoa hồng</p>
          <p className="text-xs text-[#6B766F]">
            Chứng chỉ môi giới và tài khoản ngân hàng nhận thanh toán hoa hồng dự án
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            aria-label="Thông tin tài khoản nhận hoa hồng"
            placeholder="Ngân hàng · Chi nhánh · Số tài khoản"
            autoComplete="off"
            value={commissionBank}
            onChange={(e) => {
              setCommissionBank(e.target.value);
              setCommissionSaved(false);
            }}
            className="flex-1 h-10 px-3.5 text-sm bg-[#FAF8F2] border border-[#DDD6C3] rounded-xl"
          />
          <button
            type="button"
            onClick={() => setCommissionSaved(commissionBank.trim().length > 0)}
            className="h-10 px-5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer shrink-0"
          >
            {commissionSaved ? 'Đã ghi nhận (phiên này)' : 'Lưu hồ sơ'}
          </button>
        </div>
      </div>

      {/* Giao diện Theme Selector */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-3.5 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <p className="text-sm font-bold text-[#15241F]">Giao diện</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = workspaceTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setWorkspaceTheme(opt.id)}
                className={`py-3 px-3 rounded-xl border flex flex-col items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0E5B45] text-white border-[#0E5B45]'
                    : 'bg-[#FAF8F2] text-[#3D4B45] border-[#E7E1CF] hover:bg-[#F1ECE0]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#6B766F]">
          Tự động theo giờ: sáng 6:00 – 18:00 dễ nhìn ngoài trời, tối từ 18:00 dịu mắt khi làm việc buổi tối.
        </p>
      </div>

      {/* Quyền truy cập trên máy này */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <p className="text-sm font-bold text-[#15241F]">Quyền truy cập trên máy này</p>
        <div className="divide-y divide-[#F0ECE0]">
          {[
            {
              label: 'Thông báo',
              desc: 'Báo khách mới, lịch hẹn, tin nhắn ngay khi có cập nhật',
              icon: Bell,
              enabled: permNoti,
              toggle: () => void requestNotificationPermission(),
            },
            {
              label: 'Camera',
              desc: 'Chụp ảnh dự án, hoạt động, biên lai cọc gửi đối chiếu',
              icon: Camera,
              enabled: permCamera,
              toggle: () => void requestCameraPermission(),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="py-3 first:pt-0 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#F5F2E8] text-[#15241F] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#15241F]">{item.label}</p>
                    <p className="text-xs text-[#6B766F]">{item.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={item.toggle}
                  disabled={item.enabled}
                  className={`h-8 px-3.5 text-xs font-semibold rounded-lg cursor-pointer shrink-0 ${
                    item.enabled
                      ? 'bg-[#EDF5F1] text-[#0E5B45]'
                      : 'bg-[#0E5B45] text-white'
                  }`}
                >
                  {item.enabled ? 'Đã cho phép' : 'Cho phép'}
                </button>
              </div>
            );
          })}
          {[
            { label: 'Lịch', desc: 'Thêm lịch hẹn xem dự án bằng 1 chạm', icon: Calendar },
            { label: 'Cuộc gọi', desc: 'Gọi khách và ghi chú ngay sau cuộc gọi', icon: Phone },
          ].map((ready) => {
            const Icon = ready.icon;
            return (
              <div key={ready.label} className="py-3 last:pb-0 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#F5F2E8] text-[#15241F] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#15241F]">{ready.label}</p>
                    <p className="text-xs text-[#6B766F]">{ready.desc}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E5B45] shrink-0">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" /> Sẵn sàng
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {permMsg && (
        <p className="text-xs text-[#0E5B45] -mt-2" role="status">
          {permMsg}
        </p>
      )}

      {/* Ngày sinh */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <p className="text-sm font-bold text-[#15241F]">Ngày sinh</p>
        <div className="flex gap-2.5">
          <input
            type="date"
            aria-label="Ngày sinh"
            value={birthday}
            onChange={(e) => {
              setBirthday(e.target.value);
              setBirthdaySaved(false);
            }}
            className="flex-1 h-10 px-3.5 text-sm bg-[#FAF8F2] border border-[#DDD6C3] rounded-xl font-mono-tabular"
          />
          <button
            type="button"
            onClick={() => setBirthdaySaved(birthday.length > 0)}
            className="h-10 px-5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer"
          >
            {birthdaySaved ? 'Đã ghi nhận' : 'Lưu'}
          </button>
        </div>
      </div>

      {/* Bảo mật & Đồng bộ Cloud */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Laptop className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
            <p className="text-sm font-bold text-[#15241F]">Phiên đăng nhập & Đồng bộ Cloud</p>
          </div>
          <span className="text-xs font-semibold text-[#0E5B45]">Thiết bị này</span>
        </div>

        <p className="text-xs text-[#5A6760] leading-relaxed">
          Tài khoản sử dụng xác thực Google OAuth an toàn (không lưu mật khẩu cục bộ). Mọi quyền Quản trị viên, Đối tác và Khách hàng đều được kiểm soát nghiêm ngặt bởi Firestore Security Rules.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {!isCloudAdmin ? (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="h-10 px-4 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer"
            >
              Đăng nhập Google quản trị
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                const msg = await seedDemoToCloud();
                setSyncMsg(msg);
              }}
              className="inline-flex items-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              Đẩy bảng hàng & cấu hình lên Firestore
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('login')}
            className="h-10 px-4 text-xs font-semibold text-[#15241F] bg-[#F5F2E8] hover:bg-[#EAE4D3] rounded-xl cursor-pointer"
          >
            Đổi vai trò (Quản trị · Đối tác · Khách)
          </button>
        </div>
        {syncMsg && <p className="text-xs font-semibold text-[#0E5B45]">{syncMsg}</p>}
      </div>

      {/* Quyền của bạn trên website */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <p className="text-sm font-bold text-[#15241F]">Quyền của bạn trên hệ thống</p>
        <div className="grid grid-cols-2 gap-2.5 text-xs text-[#2A3832]">
          {[
            'Quản lý bảng hàng & dự án',
            'Phân bổ & chăm sóc khách CRM',
            'Duyệt tài khoản Đối tác F1',
            'Xuất bản tin tức & Web dự án',
            'Ghi nhận giao dịch Booking / Cọc',
            'Sử dụng Trợ lý AI bán hàng',
          ].map((perm) => (
            <div key={perm} className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#0E5B45] shrink-0" aria-hidden="true" />
              <span>{perm}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Footer Actions */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl divide-y divide-[#F0ECE0] shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <button
          type="button"
          onClick={() => navigate('public')}
          className="w-full px-5 py-3.5 flex items-center justify-between text-sm font-semibold text-[#15241F] hover:bg-[#FAF8F2] cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <ExternalLink className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
            Xem website dự án
          </span>
          <ChevronRight className="w-4 h-4 text-[#6B766F]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full px-5 py-3.5 flex items-center justify-between text-sm font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Đăng xuất
          </span>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
