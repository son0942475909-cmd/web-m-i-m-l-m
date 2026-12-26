import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw, Route, ScanLine, X } from 'lucide-react';
import { useModalBehavior } from '../../../hooks/useModalBehavior';
import { flycams, flycamUrl, KUULA_SCENES, stops, type Stop } from './itinerary';

export function KuulaButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="tour-action" type="button" aria-haspopup="dialog" onClick={onOpen}>
      <ScanLine size={19} aria-hidden="true" /> Tour 360°
    </button>
  );
}

interface KuulaViewerProps {
  stop: Stop;
  onClose: () => void;
  onExplore?: (stop: Stop) => void;
  initialSceneId?: (typeof KUULA_SCENES)[keyof typeof KUULA_SCENES];
  contextTitle?: string;
}

function Panorama({ id }: { id: NonNullable<Stop['kuula']> }) {
  const [status, setStatus] = useState<'loading' | 'slow' | 'loaded'>('loading');
  useEffect(() => {
    if (status !== 'loading') return;
    const timer = window.setTimeout(() => setStatus('slow'), 9000);
    return () => window.clearTimeout(timer);
  }, [status]);
  return (
    <>
      {status !== 'loaded' && (
        <p className="tour-loading" role="status">
          {status === 'loading' ? 'Đang mở tour 360°…' : 'Tải chậm? Thử tải lại hoặc mở trên Kuula.'}
        </p>
      )}
      <iframe
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('slow')}
        src={flycamUrl(id)}
        title={'Flycam 360° Mỹ Lâm · ' + flycams.find((cam) => cam.id === id)?.label}
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </>
  );
}

// Cross-origin navigation belongs to Kuula. Buttons select the starting panorama.
export function KuulaViewer({ stop, onClose, onExplore, initialSceneId, contextTitle }: KuulaViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id, setId] = useState(initialSceneId ?? stop.kuula ?? KUULA_SCENES.hills);
  const destination = flycams.find((cam) => cam.id === id)!.destination;
  const point = stops.find((item) => item.id === destination)!;
  const [restart, setRestart] = useState(0);
  const close = () => dialog.current?.close();
  useModalBehavior(true, close);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} aria-label="Tour 360° Vinhomes Mỹ Lâm" className="tour-viewer" onClose={onClose}>
      <div className="tour-viewer-bar">
        <button type="button" aria-label="Đóng tour 360°" onClick={close}>
          <X aria-hidden="true" size={20} /> <span>Đóng</span>
        </button>
        <strong>{contextTitle || 'Mỹ Lâm · 360°'}</strong>
        <button type="button" onClick={() => setRestart((version) => version + 1)}>
          <RotateCcw size={16} aria-hidden="true" /> Tải lại
        </button>
        {onExplore && (
          <button type="button" title={'Tiếp tục bằng ảnh · ' + point.title}
            onClick={() => { close(); onExplore(point); }}>
            <Route size={16} aria-hidden="true" /> {point.label}
          </button>
        )}
        <a href={flycamUrl(id)} target="_blank" rel="noopener noreferrer">
          <span>Mở trên </span>Kuula <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <Panorama key={id + restart} id={id} />
      <div className="tour-flycams" role="group" aria-label="Chọn điểm xuất phát cho flycam 360°">
        {flycams.map((cam) => (
          <button
            key={cam.id}
            type="button"
            aria-pressed={id === cam.id}
            onClick={() => {
              setId(cam.id);
              setRestart((version) => version + 1);
            }}
          >
            {cam.label}
          </button>
        ))}
      </div>
    </dialog>
  );
}
