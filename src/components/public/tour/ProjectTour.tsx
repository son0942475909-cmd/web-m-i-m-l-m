import { useRef, useState, type CSSProperties } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Compass,
  Expand,
  MapPin,
  Minimize,
  Plus,
  Route,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { HEADLINE_METRICS, SUBDIVISIONS } from '../../../data/projectData';
import { useModalBehavior } from '../../../hooks/useModalBehavior';
import { KuulaButton, KuulaViewer } from './KuulaViewer';
import { SceneCamera } from './SceneCamera';
import { photoSrcSet } from '../../../data/myLamPhotos';
import {
  breadcrumbs,
  destinations,
  gate,
  kuulaUrl,
  overview,
  stops,
  visualNote,
  type Stop,
} from './itinerary';
import { useTour } from './useTour';
import './tour.css';

interface ProjectTourProps {
  showAmenities: boolean;
  showZones: boolean;
  /** Có ô "Tìm căn mẫu" ngay bên dưới hay không (tắt khi chưa mở bán). */
  showUnitSearch: boolean;
  onInquiry?: (interest: string) => void;
}

export function ProjectTour({ showAmenities, showZones, showUnitSearch, onInquiry }: ProjectTourProps) {
  const {
    stage,
    image,
    scene,
    finishTransition,
    viewing,
    openViewer,
    closeViewer,
    zoom,
    setZoom,
    loading,
    failure,
    setFailure,
    fullscreen,
    visit,
    toggleFullscreen,
    exitFullscreen,
    notice,
  } = useTour(showAmenities);
  const { stop, previous, reverse, origin } = scene;
  const shift = previous?.image === stop.image;
  const startView = shift
    ? ({
        '--from-position': previous.position,
        '--from-scale': previous.transform,
      } as CSSProperties)
    : undefined;
  const choices = destinations(stop);
  const path = breadcrumbs(stop);
  const amenity = stop.amenity;
  const directory = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useModalBehavior(open, () => directory.current?.close());

  const go = (target: Stop, pin?: HTMLElement) => {
    directory.current?.close();
    visit(target, pin);
  };

  const inquire = async () => {
    await exitFullscreen();
    onInquiry?.('Tư vấn tham quan · ' + stop.title);
  };

  return (
    <section
      id="tham-quan"
      ref={stage}
      className="ml-tour"
      aria-label="Tham quan Vinhomes Mỹ Lâm"
      tabIndex={-1}
      data-start={stop === overview}
      data-expanded={fullscreen}
      data-stop={stop.id}
      data-zoom={zoom}
    >
      <div
        className="tour-frame"
        key={stop.id}
        data-reverse={reverse && !shift}
        data-moving={Boolean(previous) && !shift}
        data-shift={shift}
        style={startView}
        onAnimationEnd={finishTransition}
      >
        <SceneCamera
          image={image}
          stop={stop}
          zoom={zoom}
          onFailure={() => setFailure(true)}
          onReady={() => setFailure(false)}
        />
        {previous && !shift && (
          <div className="tour-fade" style={{ transformOrigin: origin }}>
            <img
              src={previous.image}
              srcSet={photoSrcSet(previous.image)}
              sizes="100vw"
              alt=""
              style={{
                objectPosition: previous.position,
                transformOrigin: previous.position,
                transform: previous.transform,
              }}
            />
          </div>
        )}
      </div>
      <div className="tour-shade" />
      <p className="sr-only" role="status">
        {loading ? 'Đang tải cảnh…' : stop.title}
      </p>
      {loading && (
        <span className="tour-loading" aria-hidden="true">
          Đang tải cảnh…
        </span>
      )}
      {(failure || notice) && (
        <p className="tour-notice" role="alert">
          {failure ? 'Chưa tải được ảnh. Bạn vẫn có thể chọn điểm tham quan.' : notice}
        </p>
      )}

      {stop !== overview && (
        <nav className="tour-path" aria-label="Lối tham quan">
          {path.slice(0, -1).map((item) => (
            <button key={item.id} type="button" onClick={() => go(item)}>
              {item.label}
            </button>
          ))}
          <span aria-current="step">{stop.label}</span>
        </nav>
      )}

      {showAmenities && !zoom && choices.length > 0 && (
        <div
          key={`pins-${stop.id}`}
          className="tour-pins"
          data-count={choices.length}
          role="group"
          aria-label="Hướng đi tiếp"
        >
          {choices.map((choice) => (
            <button
              key={choice.id}
              className="tour-pin"
              type="button"
              onClick={(event) =>
                go(choice, event.currentTarget.querySelector('.tour-beacon') ?? undefined)
              }
            >
              <span className="tour-beacon">
                <Plus size={17} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="tour-label">
                {choice.label}
                <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      )}

      {stop === overview ? (
        <div className="tour-pane tour-intro">
          <p className="tour-kicker">
            <MapPin size={14} aria-hidden="true" />
            Tuyên Quang, Việt Nam
          </p>
          <h1>
            <span>Vinhomes</span> Mỹ Lâm
          </h1>
          <p className="tour-subtitle">Đô thị nghỉ dưỡng khoáng nóng</p>
          <dl>
            <div>
              <dt>Quy mô</dt>
              <dd>{HEADLINE_METRICS[0].value}</dd>
            </div>
            {showZones && (
              <div>
                <dt>Phân khu</dt>
                <dd>{String(SUBDIVISIONS.length).padStart(2, '0')}</dd>
              </div>
            )}
            {showAmenities && (
              <div>
                <dt>Tiện ích</dt>
                <dd>{String(stops.filter((item) => item.amenity).length).padStart(2, '0')}</dd>
              </div>
            )}
          </dl>
          <KuulaButton onOpen={openViewer} />
          {showAmenities ? (
            <button
              type="button"
              className="tour-walk"
              onClick={() => go(gate, stage.current?.querySelector('.tour-beacon') ?? undefined)}
            >
              Khám phá tiện ích <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : (
            !fullscreen &&
            (showZones || showUnitSearch) && (
              <a className="tour-walk" href={showZones ? '#phan-khu' : '#tim-can'}>
                {showZones ? 'Khám phá phân khu' : 'Tìm căn mẫu'}{' '}
                <ArrowDown size={18} aria-hidden="true" />
              </a>
            )
          )}
        </div>
      ) : (
        <div className="tour-pane tour-details" key={`details-${stop.id}`}>
          <p className="tour-kicker">
            <Compass size={16} aria-hidden="true" />
            {amenity ? amenity.status : 'Lối đi mô phỏng · Chọn hướng'}
          </p>
          <h2>{stop.title}</h2>
          {amenity && <p className="tour-summary">{amenity.summary}</p>}
          <div className="tour-detail-actions">
            <button type="button" onClick={() => go(path[path.length - 2])}>
              <ArrowLeft size={17} aria-hidden="true" /> Quay lại
            </button>
            {amenity && onInquiry && (
              <button type="button" onClick={inquire}>
                Nhận tư vấn <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="tour-dock">
        <div className="tour-note">
          {stop === overview && !fullscreen && showUnitSearch && (
            <a href="#tim-can">
              <ArrowDown size={15} aria-hidden="true" /> Tìm căn mẫu
            </a>
          )}
          <span>
            {zoom ? 'Kéo ảnh để nhìn quanh' : visualNote(stop)}
          </span>
        </div>
        <div className="tour-controls">
          {stop !== overview && <KuulaButton compact onOpen={openViewer} />}
          {showAmenities && (
            <button
              type="button"
              className="tour-index"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => {
                directory.current?.showModal();
                setOpen(true);
              }}
            >
              <Route size={18} aria-hidden="true" /> Hành trình
            </button>
          )}
          <button
            type="button"
            aria-label={zoom ? 'Thu nhỏ ảnh' : 'Phóng gần ảnh'}
            aria-pressed={zoom}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}
          </button>
          {document.fullscreenEnabled && (
            <button
              type="button"
              aria-label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              aria-pressed={fullscreen}
              onClick={toggleFullscreen}
            >
              {fullscreen ? <Minimize aria-hidden="true" /> : <Expand aria-hidden="true" />}
            </button>
          )}
        </div>
      </div>

      {viewing && (
        <KuulaViewer
          url={kuulaUrl(stop)}
          onClose={closeViewer}
          onExplore={showAmenities ? () => go(gate) : undefined}
        />
      )}

      <dialog
        className="tour-directory"
        ref={directory}
        aria-label="Hành trình tham quan"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) directory.current?.close();
        }}
      >
        <div>
          <div className="tour-directory-header">
            <h2>Hành trình</h2>
            <button
              type="button"
              aria-label="Đóng hành trình"
              onClick={() => directory.current?.close()}
            >
              <X aria-hidden="true" />
            </button>
          </div>
          <p>
            Chọn điểm đến để xem ảnh. Các lối đi được mô phỏng và không thể hiện vị trí thực tế.
          </p>
          {open &&
            stops.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item)}
                aria-current={item === stop ? 'step' : undefined}
              >
                <span>{String(i + 1).padStart(2, '0')}</span>
                <img
                  alt=""
                  width={64}
                  height={42}
                  src={item.image}
                  srcSet={photoSrcSet(item.image)}
                  sizes="64px"
                  style={{ objectPosition: item.focus + '% center' }}
                />
                {item.title}
                <ArrowUpRight size={17} aria-hidden="true" />
              </button>
            ))}
        </div>
      </dialog>
    </section>
  );
}
