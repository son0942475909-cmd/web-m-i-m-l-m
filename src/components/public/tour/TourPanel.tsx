import { useEffect, useRef } from 'react';
import { ArrowUpRight, Check, ChevronRight, Footprints, MapPinned, Navigation, X } from 'lucide-react';
import { photoSrcSet } from '../../../data/myLamPhotos';
import { useModalBehavior } from '../../../hooks/useModalBehavior';
import { mainViews, mediaLinks, switchRoute, viewsAt, walkViews, type TourView } from './itinerary';
import { defaults, durations } from './useTour';

const headings = {
  route: 'Hành trình',
  settings: 'Cài đặt tham quan',
  map: 'Google Maps',
};

export type Panel = keyof typeof headings;

interface TourPanelProps {
  panel: Panel;
  links: ReturnType<typeof mediaLinks>;
  view: TourView;
  showAmenities: boolean;
  settings: typeof defaults;
  onChange: (value: typeof defaults) => void;
  onVisit: (item: TourView) => void;
  onClose: () => void;
}

export function TourPanel({ panel, links, view, showAmenities, settings, onChange, onVisit, onClose }: TourPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  useModalBehavior(true, close);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, []);
  const { stop, walking } = view;
  const route = walking ? walkViews : mainViews;
  const alternate = switchRoute(view);
  return (
    <dialog
      className="tour-directory"
      ref={dialog}
      aria-labelledby="tour-heading"
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <div>
        <div className="tour-directory-header">
          <h2 id="tour-heading">{headings[panel]}</h2>
          <button type="button" aria-label="Đóng" onClick={close}><X size={20} /></button>
        </div>
        {showAmenities && panel !== 'settings' && (
          <button className="tour-alternate" type="button" onClick={() => { close(); onVisit(alternate); }}>
            <Footprints size={20} />
            <span>
              {walking ? 'Trở về hành trình đầy đủ' : 'Dạo bộ qua ảnh'}
              <small>{walking ? alternate.stop.title : `${walkViews.length} góc chụp tầm mắt · Lộ trình mô phỏng`}</small>
            </span>
            <ChevronRight size={18} />
          </button>
        )}
        {panel === 'route' && (
          <>
            <p>Chọn điểm dừng hoặc dùng nút phát để xem lần lượt các góc ảnh. Lộ trình chỉ mang tính minh họa.</p>
            <div className="tour-list">
              {route.map((item, i) => {
                const count = walking ? 1 : viewsAt(item.stop).length;
                const current = walking ? item === view : item.stop === stop;
                return (
                  <button
                    key={item.hash}
                    type="button"
                    onClick={() => { close(); onVisit(item); }}
                    aria-current={current ? 'step' : undefined}
                  >
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    <img alt="" width={64} height={44} src={item.image} srcSet={photoSrcSet(item.image)}
                      sizes="64px" style={{ objectPosition: item.focus + '% center' }} />
                    <span>{item.title}{count > 1 && <small>{count} góc ảnh</small>}</span>
                    {current ? <Check size={18} /> : <ChevronRight size={16} />}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {panel === 'settings' && (
          <div className="tour-options">
            {showAmenities && <fieldset>
              <legend>Thời gian mỗi ảnh khi tự chạy</legend>
              <div>
                {durations.map((seconds) => (
                  <button key={seconds} type="button" aria-pressed={settings.seconds === seconds}
                    onClick={() => onChange({ ...settings, seconds })}>
                    {seconds} giây
                  </button>
                ))}
              </div>
            </fieldset>}
            {showAmenities && <label>
              Hiện hướng đi trên ảnh
              <input type="checkbox" role="switch" checked={settings.pins}
                onChange={(e) => onChange({ ...settings, pins: e.target.checked })} />
            </label>}
            <label>
              Hiệu ứng chuyển cảnh
              <input type="checkbox" role="switch" checked={settings.motion}
                onChange={(e) => onChange({ ...settings, motion: e.target.checked })} />
            </label>
            <label>
              Tiết kiệm dữ liệu
              <input type="checkbox" role="switch" checked={settings.saveData}
                onChange={(e) => onChange({ ...settings, saveData: e.target.checked })} />
            </label>
            <p>Kéo để nhìn quanh. Nhấn đúp để phóng to hoặc thu nhỏ. Khi phóng to, dùng hai ngón tay để điều chỉnh.</p>
            <button type="button" onClick={() => onChange(defaults)}>Khôi phục mặc định</button>
          </div>
        )}
        {panel === 'map' && (
          <div className="tour-map">
            <h3><MapPinned size={18} /> {stop.contextOnly ? 'Vinhomes Mỹ Lâm' : stop.title}</h3>
            {links.streetView ? (
              <a href={links.streetView} target="_blank" rel="noopener noreferrer">
                Xem phố tại lối vào dự án <ArrowUpRight size={17} />
              </a>
            ) : (
              <p>Để xem phố, mở Google Maps, chọn Lớp bản đồ → Chế độ xem phố rồi chạm vào đường màu xanh. Hình ảnh chỉ có ở nơi Google đã ghi hình.</p>
            )}
            <p>Kiểm tra điểm ghim tại Mỹ Lâm, Tuyên Quang trước khi đi. Các lối trong tour là mô phỏng.</p>
            <a href={links.maps} target="_blank" rel="noopener noreferrer">
              Tìm trên Google Maps <ArrowUpRight size={17} />
            </a>
            <a href={links.directions} target="_blank" rel="noopener noreferrer">
              <Navigation size={16} /> Chỉ đường đến khu vực
            </a>
          </div>
        )}
      </div>
    </dialog>
  );
}
