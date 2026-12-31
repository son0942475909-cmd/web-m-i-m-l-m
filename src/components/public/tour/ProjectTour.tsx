import { useState } from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, ChevronsUp,
  Compass, Expand, Footprints, MapPin, MapPinned, Minimize, Pause, Play, Route, Settings2,
  Video, ZoomIn, ZoomOut,
} from 'lucide-react';
import { HEADLINE_METRICS, SUBDIVISIONS } from '../../../data/projectData';
import { resolveThemedPhoto } from '../../../data/myLamNightPhotos';
import { HeroSplitReveal } from '../HeroSplitReveal';
import { thumbnail } from '../photoDelivery';
import { KuulaButton, KuulaViewer } from './KuulaViewer';
import { SceneCamera } from './SceneCamera';
import { TourPanel, type Panel } from './TourPanel';
import { breadcrumbs, destinations, gate, mainViews, mediaLinks, overview, stops, switchRoute, viewsAt, visualNote, walkViews } from './itinerary';
import { useTour } from './useTour';
import './tour.css';

interface ProjectTourProps {
  showAmenities: boolean;
  showZones: boolean;
  showUnitSearch: boolean;
  showVideos: boolean;
  onInquiry?: (interest: string) => void;
  isNight?: boolean;
  onSelectThemeMode?: (mode: 'light' | 'dark') => void;
}

const number = (n: number) => String(n).padStart(2, '0');

export function ProjectTour({
  showAmenities,
  showZones,
  showUnitSearch,
  showVideos,
  onInquiry,
  isNight = false,
  onSelectThemeMode,
}: ProjectTourProps) {
  const {
    stage, image, scene, target, finishTransition, viewing, openViewer, closeViewer,
    zoom, setZoom, loading, failure, fullscreen, visit, toggleFullscreen,
    avifSrcSet, onImageFailure, onImageReady,
    exitFullscreen, notice, settings, setSettings, playing, togglePlay, retryView, pause, anticipateStart,
  } = useTour(showAmenities);
  const { view, previous, reverse, origin } = scene;
  const { stop, walking } = view;
  const isSplitHero = stop === overview && !walking && zoom <= 1;
  const themedStop = !walking && isNight ? resolveThemedPhoto(view.image, true) : null;
  const activeView = themedStop?.isDedicatedNight ? { ...view, image: themedStop.src } : view;
  const links = mediaLinks(stop, {
    videoId: import.meta.env.VITE_MY_LAM_VIDEO_ID,
    gatePanoId: import.meta.env.VITE_MY_LAM_GATE_PANO_ID,
  });
  const videoLabel = links.video ? 'Xem video giới thiệu dự án trên YouTube' : 'Tìm video giới thiệu trên YouTube';
  const choices = destinations(stop);
  const path = breadcrumbs(stop);
  const angles = viewsAt(stop);
  const route = walking ? walkViews : mainViews;
  const index = walking ? route.indexOf(view) : stops.indexOf(stop);
  const pending = target.walking !== walking ? index
    : walking ? route.indexOf(target) : stops.indexOf(target.stop);
  const [panel, setPanel] = useState<Panel | null>(null);
  const zoomed = zoom > 1;
  const primary = view === angles[0];
  const next = route[(pending + 1) % route.length];
  const back = route[(pending + route.length - 1) % route.length];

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
      data-view={view.hash}
      data-zoom={zoomed}
      data-walk={Boolean(walking)}
      data-motion={settings.motion}
      onPointerDownCapture={(e) => {
        if (!(e.target as Element).closest('.tour-play')) pause();
      }}
      onKeyDownCapture={(e) => {
        if (!(e.target as Element).closest('.tour-play')) pause();
        if (e.key === 'Escape' && !panel && !viewing) setZoom(1);
        if (showAmenities && e.target === e.currentTarget && !zoomed) {
          if (e.key === 'ArrowLeft') visit(back);
          if (e.key === 'ArrowRight') visit(next);
        }
      }}
    >
      <div
        className="tour-frame"
        key={isSplitHero ? 'hero-split' : activeView.image}
        data-reverse={reverse}
        data-moving={Boolean(previous) && !isSplitHero}
        onAnimationEnd={finishTransition}
        style={isSplitHero ? { zIndex: 0 } : undefined}
      >
        {isSplitHero ? (
          <HeroSplitReveal isNight={isNight} onQuickThemeSelect={onSelectThemeMode} />
        ) : (
          <>
            <SceneCamera
              image={image}
              view={activeView}
              zoom={zoom}
              saveData={settings.saveData}
              avifSrcSet={themedStop?.isDedicatedNight ? undefined : avifSrcSet}
              onZoom={setZoom}
              onFailure={onImageFailure}
              onReady={onImageReady}
            />
            {previous && (
              <div className="tour-fade" style={{ transformOrigin: origin }}>
                <img src={previous.image} alt="" style={{
                  objectPosition: previous.position, transformOrigin: previous.position, transform: previous.transform,
                }} />
              </div>
            )}
          </>
        )}
      </div>
      <div className="tour-shade" />
      <p className="sr-only" role="status">{loading ? 'Đang tải cảnh…' : view.title}</p>
      {loading && <span className="tour-loading" aria-hidden="true">Đang tải cảnh…</span>}
      {retryView && (
        <p className="tour-notice" role="alert">
          Chưa tải được ảnh {retryView.title}.{' '}
          <button type="button" onClick={() => visit(retryView)}>Thử lại</button>
        </p>
      )}
      {!retryView && (failure || notice) && (
        <p className="tour-notice" role="alert">
          {failure ? 'Chưa tải được ảnh. Bạn vẫn có thể chọn điểm tham quan.' : notice}
        </p>
      )}

      {walking && !zoomed && (
        <button className="tour-exit" type="button" onClick={() => visit(switchRoute(view))}>
          <ChevronLeft size={17} /> Thoát dạo bộ
        </button>
      )}
      {stop !== overview && !walking && !zoomed && (
        <nav className="tour-path" aria-label="Lối tham quan">
          {path.slice(0, -1).map((item) => (
            <button key={item.id} type="button" onClick={() => visit(item)}>
              {item.label} <ChevronRight size={13} aria-hidden="true" />
            </button>
          ))}
          <span aria-current="step">{stop.label}</span>
        </nav>
      )}

      {walking && !zoomed && settings.pins && (
        <div className="tour-step">
          <button className="tour-pin" type="button" onClick={(e) => visit(next, e.currentTarget)}>
            <span className="tour-beacon"><ChevronsUp size={23} /></span>
            <span className="tour-label">{index === route.length - 1 ? 'Về lối vào' : next.title}</span>
          </button>
        </div>
      )}

      {showAmenities && settings.pins && !zoomed && primary && choices.length > 0 && (
        <div key={stop.id} className="tour-pins" data-count={choices.length} role="group" aria-label="Hướng đi mô phỏng">
          {choices.map((choice) => (
            <button key={choice.id} className="tour-pin" type="button" title={choice.title}
              onClick={(event) => visit(choice, event.currentTarget)}>
              <span className="tour-label">
                <img alt="" width={38} height={38} src={thumbnail(choice.image)} fetchPriority="low" />
                {choice.label}
              </span>
              <span className="tour-beacon"><ChevronsUp size={23} aria-hidden="true" /></span>
            </button>
          ))}
        </div>
      )}

      {!zoomed && (
        <div className="tour-content" style={isSplitHero ? { position: 'relative', zIndex: 2 } : undefined}>
          {stop === overview ? (
            <div className="ml-hero-glass" data-testid="hero-glass-metrics">
              <div className="ml-hero-glass-title">
                <p className="tour-kicker"><MapPin size={13} aria-hidden="true" /> Tuyên Quang · Đô thị nghỉ dưỡng khoáng nóng</p>
                <h1><span>Vinhomes</span>Mỹ Lâm</h1>
              </div>

              <dl className="ml-hero-glass-metrics">
                <div><dt>Quy mô tổng thể</dt><dd>{HEADLINE_METRICS[0].value}</dd></div>
                <div><dt>Khoáng nóng tự nhiên</dt><dd>63–65°C</dd></div>
                {showZones && <div><dt>Phân khu</dt><dd>{number(SUBDIVISIONS.length)}</dd></div>}
                {showAmenities && <div><dt>Tiện ích</dt><dd>{number(stops.filter((item) => item.amenity).length)}</dd></div>}
              </dl>

              <div className="tour-actions">
                {showAmenities ? (
                  <button type="button" className="tour-walk"
                    onPointerEnter={anticipateStart} onFocus={anticipateStart}
                    onClick={() => visit(gate, stage.current?.querySelector('.tour-beacon') ?? undefined)}>
                    Bắt đầu hành trình <ArrowRight size={17} aria-hidden="true" />
                  </button>
                ) : !fullscreen && (showZones || showUnitSearch) && (
                  <a className="tour-walk" href={showZones ? '#phan-khu' : '#tim-can'}>
                    {showZones ? 'Khám phá phân khu' : 'Tìm căn mẫu'} <ArrowDown size={17} />
                  </a>
                )}
                <KuulaButton onOpen={openViewer} />
              </div>
            </div>
          ) : (
            <div className="tour-pane tour-details" key={stop.id}>
              <p className="tour-kicker"><Compass size={16} aria-hidden="true" />
                {walking ? 'Dạo bộ qua ảnh · Mô phỏng' : stop.amenity?.status ?? 'Lối đi mô phỏng · Chọn hướng'}
              </p>
              <h2>{walking ? view.title : stop.title}</h2>
              {!walking && stop.amenity && <p className="tour-summary">{stop.amenity.summary}</p>}
              <div className="tour-actions">
                <KuulaButton onOpen={openViewer} />
                {stop === gate && !walking && (
                  <button type="button" onClick={() => visit(switchRoute(view))}>
                    <Footprints size={17} /> Dạo bộ qua ảnh
                  </button>
                )}
                {stop.amenity && onInquiry && (
                  <button type="button" onClick={inquire}>Nhận tư vấn <ArrowUpRight size={16} /></button>
                )}
              </div>
            </div>
          )}
          {!walking && angles.length > 1 && (
            <div className="tour-angles" role="group" aria-label={'Góc ảnh · ' + stop.title}>
              <p><span>{number(angles.indexOf(view) + 1)} / {number(angles.length)}</span> {primary ? 'Góc chính' : view.title}</p>
              <div>
                {angles.map((angle) => (
                  <button key={angle.hash} type="button" aria-label={angle.title} title={angle.title}
                    aria-pressed={angle === view} onClick={() => visit(angle)}>
                    <img alt="" width={72} height={48} src={thumbnail(angle.image)} fetchPriority="low" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="tour-caption">
        <span>{zoomed ? 'Kéo ảnh để nhìn quanh' : visualNote(stop)}</span>
        {stop === overview && !fullscreen && showUnitSearch && <a href="#tim-can">Tìm căn mẫu ↓</a>}
      </div>
      <div className="tour-dock">
        {showAmenities && !zoomed && (
          <div className="tour-route">
            <button type="button" className="tour-play" aria-label={playing ? 'Tạm dừng' : 'Tự chạy hành trình'}
              title={playing ? 'Tạm dừng' : 'Tự chạy hành trình'} onClick={togglePlay}>
              {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
              {playing && !loading && (
                <svg key={view.hash} aria-hidden="true" viewBox="0 0 44 44">
                  <circle cx="22" cy="22" r="20" pathLength="1" style={{ animationDuration: settings.seconds + 's' }} />
                </svg>
              )}
            </button>
            <button type="button" aria-label={'Điểm trước · ' + back.title} title={back.title} onClick={() => visit(back)}>
              <ChevronLeft size={20} />
            </button>
            <button type="button" className="tour-index" aria-haspopup="dialog" onClick={() => setPanel('route')}>
              {walking ? <Footprints size={17} /> : <Route size={17} />}<span>{walking ? 'Dạo bộ' : 'Hành trình'}</span>
              <b>{number(index + 1)} <small>/ {number(route.length)}</small></b>
              <span className="sr-only">Chọn điểm đến</span>
            </button>
            <button type="button" aria-label={'Điểm tiếp · ' + next.title} title={next.title} onClick={() => visit(next)}>
              <ChevronRight size={20} />
            </button>
          </div>
        )}
        {zoomed && (
          <label className="tour-scale">
            <input type="range" aria-label="Độ phóng ảnh" min="1" max="3" step="0.1"
              value={zoom} onChange={(e) => setZoom(e.target.valueAsNumber)} />
            {zoom.toFixed(1)}×
          </label>
        )}
        <div className="tour-controls">
          {!zoomed && (
            <>
              {showVideos && isSplitHero && !fullscreen && !links.video ? (
                <a href="#video-du-an" aria-label="Xem video dự án" title="Xem video dự án">
                  <Video size={18} /><span>Video <ArrowDown size={13} /></span>
                </a>
              ) : (
                <a href={links.video ?? links.youtube} target="_blank" rel="noopener noreferrer"
                  aria-label={videoLabel} title={videoLabel}>
                  <Video size={18} /><span>YouTube <ArrowUpRight size={13} /></span>
                </a>
              )}
              <button type="button" aria-haspopup="dialog" aria-label="Google Maps và Chế độ xem phố"
                title="Google Maps và Chế độ xem phố" onClick={() => setPanel('map')}>
                <MapPinned size={18} /><span>Google Maps</span>
              </button>
              <button type="button" aria-label="Cài đặt tham quan" title="Cài đặt tham quan"
                aria-haspopup="dialog" onClick={() => setPanel('settings')}>
                <Settings2 size={18} />
              </button>
            </>
          )}
          <button type="button" aria-label={zoomed ? 'Thu nhỏ ảnh' : 'Phóng gần ảnh'}
            title={zoomed ? 'Thu nhỏ ảnh' : 'Phóng gần ảnh'} aria-pressed={zoomed} onClick={() => setZoom(zoomed ? 1 : 2)}>
            {zoomed ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
          </button>
          {document.fullscreenEnabled && (
            <button type="button" aria-label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              title={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'} aria-pressed={fullscreen} onClick={toggleFullscreen}>
              {fullscreen ? <Minimize size={18} /> : <Expand size={18} />}
            </button>
          )}
        </div>
      </div>
      {viewing && <KuulaViewer stop={stop} onClose={closeViewer}
        onExplore={showAmenities ? visit : undefined} />}
      {panel && <TourPanel panel={panel} links={links} view={view} showAmenities={showAmenities} settings={settings} onChange={setSettings}
        onVisit={visit} onClose={() => setPanel(null)} />}
    </section>
  );
}
