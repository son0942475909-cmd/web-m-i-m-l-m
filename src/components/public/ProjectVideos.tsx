import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronDown, Play, X } from 'lucide-react';
import { ProjectDialog } from './ProjectDialog';
import type { ProjectVideo } from '../../services/videoLibrary';
import { usePublicSite } from '../../services/store';
import './videos.css';

export function VideoPlayer({ video, close }: { video: ProjectVideo; close: () => void }) {
  const [failed, setFailed] = useState(false);
  const { source, title, portrait, note } = video;
  return (
    <ProjectDialog className="ml-screening" aria-labelledby="ml-film-name" onDismiss={close}>
      <div className="ml-film-bar">
        <h3 id="ml-film-name">{title}</h3>
        <button type="button" aria-label="Đóng video" onClick={close}><X aria-hidden size={23} /></button>
      </div>
      <div className="ml-film-stage" data-portrait={Boolean(portrait)}>
        {source.host === 'MP4' ? (
          failed ? <p role="alert">Không tải được video. Hãy kiểm tra kết nối hoặc mở tệp bên dưới.</p> :
          <video
            aria-label={title} src={source.open} poster={video.poster}
            controls playsInline autoPlay preload="none" onError={() => setFailed(true)}
          />
        ) : (
          <iframe
            src={source.embed} title={title + ' · ' + source.host}
            allow="encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>
      <div className="ml-film-foot">
        {note && <p>{note}</p>}
        <a href={source.open} target="_blank" rel="noopener noreferrer">
          {source.host === 'MP4' ? 'Mở tệp MP4' : 'Mở trên ' + source.host} <ArrowUpRight aria-hidden size={17} />
        </a>
      </div>
    </ProjectDialog>
  );
}

interface ProjectVideosProps {
  showNextOverview?: boolean;
}

export function ProjectVideos({ showNextOverview = false }: ProjectVideosProps) {
  const { videos } = usePublicSite();
  const [active, setActive] = useState<ProjectVideo | null>(null);
  const [limit, setLimit] = useState(4);
  const featured = videos.filter(film => film.poster);
  const linked = videos.filter(film => !film.poster);
  if (!videos.length) return null;

  return (
    <section
      id="video-du-an"
      tabIndex={-1}
      aria-labelledby="ml-film-heading"
      className="bg-white border-b border-[#E4DFD6]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-12 lg:py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="ml-eyebrow !mb-0">Video dự án</p>
            <h2 id="ml-film-heading" className="font-display text-[#12201C] text-balance">
              Khám phá Mỹ Lâm qua video
            </h2>
          </div>
          <div className="max-w-md space-y-1.5">
            <p className="text-sm text-[#45544E] leading-relaxed">
              Toàn cảnh quy hoạch phân khu từ vệ tinh và hành trình flycam thực tế khu nghỉ dưỡng khoáng nóng.
            </p>
            <p className="text-xs text-[#6B7A73]">
              <span className="font-mono-tabular font-semibold text-[#12201C]">{videos.length}</span> video thực tế
              <span aria-hidden="true"> · </span>
              Bấm chọn để xem toàn màn hình
            </p>
          </div>
        </div>

        {featured.length > 0 && (
          <div className="ml-film-grid">
            {featured.map((film, index) => (
              <button
                key={film.source.open + index} type="button" aria-haspopup="dialog"
                className="ml-film"
                data-portrait={Boolean(film.portrait)} onClick={() => setActive(film)}
              >
                <span className="sr-only">Xem </span>
                {film.poster && <img src={film.poster} alt="" loading="lazy" decoding="async" />}
                <span className="ml-film-body">
                  <span className="ml-film-play"><Play size={19} fill="currentColor" aria-hidden /></span>
                  <span>
                    <span className="ml-film-meta">
                      {film.portrait ? 'Video dọc' : 'Video ngang'}{film.duration && ' · ' + film.duration}
                      {film.source.host !== 'MP4' && ' · ' + film.source.host}
                    </span>
                    <span className="ml-film-title">{film.title}</span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}

        {linked.length > 0 && (
          <div className="ml-film-grid ml-film-links">
            {linked.slice(0, limit).map(film => (
              <button key={film.source.open} type="button" className="ml-film" aria-haspopup="dialog" onClick={() => setActive(film)}>
                <span className="sr-only">Xem </span>
                <span className="ml-film-play"><Play size={17} fill="currentColor" aria-hidden /></span>
                <span>
                  <span className="ml-film-meta">{film.source.host} · {film.portrait ? 'Video dọc' : 'Video ngang'}</span>
                  <span className="ml-film-title">{film.title}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {linked.length > limit && (
          <button className="ml-film-more" type="button" onClick={() => setLimit(count => count + 4)}>
            Xem thêm video <ChevronDown aria-hidden size={18} />
          </button>
        )}

        {showNextOverview && (
          <div className="mt-7 flex items-center justify-between gap-4 flex-wrap">
            <p className="text-xs text-[#6B7A73]">
              Trình phát chỉ tải khi bạn bấm xem để giữ tốc độ mượt trên di động.
            </p>
            <a href="#tong-quan" className="ml-bridge-link">
              Tiếp theo: Tổng quan &amp; mạch khoáng nóng 63–65°C
              <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>

      {/* Until the visitor chooses a clip, no player, media request or external embed exists. */}
      {active && <VideoPlayer video={active} close={() => setActive(null)} />}
    </section>
  );
}

