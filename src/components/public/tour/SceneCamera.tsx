import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type RefObject,
} from 'react';
import { photoSrcSet } from '../../../data/myLamPhotos';
import type { Stop } from './itinerary';

type Props = {
  image: RefObject<HTMLImageElement | null>;
  stop: Stop;
  zoom: boolean;
  onFailure: () => void;
  onReady: () => void;
};

// Move only within the photograph. The extra travel depends on the actual crop
// on this device, including when the viewport rotates or enters fullscreen.
export function SceneCamera({ image, stop, zoom, onFailure, onReady }: Props) {
  const drag = useRef<{ pointer: number; x: number; y: number } | null>(null);
  const [point, setPoint] = useState({ x: stop.focus, y: stop.focusY ?? 50 });
  const scale = zoom ? Math.max(1.9, (stop.scale ?? 1) * 1.4) : (stop.scale ?? 1.06);

  useEffect(() => {
    if (!zoom) setPoint({ x: stop.focus, y: stop.focusY ?? 50 });
  }, [zoom, stop]);

  const pan = (dx: number, dy: number) => {
    const img = image.current;
    if (!img?.naturalWidth) return;
    const { clientWidth: w, clientHeight: h, naturalWidth, naturalHeight } = img;
    const cover = Math.max(w / naturalWidth, h / naturalHeight) * scale;
    const clamp = (v: number) => Math.max(0, Math.min(v, 100));
    setPoint((p) => ({
      x: clamp(p.x - (dx * 100) / Math.max(1, naturalWidth * cover - w)),
      y: clamp(p.y - (dy * 100) / Math.max(1, naturalHeight * cover - h)),
    }));
  };

  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const last = drag.current;
    if (last?.pointer !== e.pointerId) return;
    pan(e.clientX - last.x, e.clientY - last.y);
    last.x = e.clientX;
    last.y = e.clientY;
  }

  const position = `${point.x}% ${point.y}%`;
  const style: CSSProperties = {
    objectPosition: position,
    transformOrigin: position,
    transform: `scale(${scale})`,
  };

  return (
    <div
      role="group"
      className="tour-pan"
      tabIndex={0}
      aria-label="Kéo ảnh hoặc dùng các phím mũi tên để nhìn quanh"
      onPointerDown={start}
      onPointerMove={move}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onKeyDown={(e) => {
        const offsets: Record<string, [number, number]> = {
          ArrowUp: [0, 45],
          ArrowDown: [0, -45],
          ArrowLeft: [60, 0],
          ArrowRight: [-60, 0],
        };
        const offset = offsets[e.key];
        if (offset) {
          e.preventDefault();
          pan(...offset);
        }
      }}
    >
      <img
        ref={image}
        src={stop.image}
        srcSet={photoSrcSet(stop.image)}
        sizes="100vw"
        alt={stop.visual === 'anh-chup' ? stop.alt : stop.alt + ' (minh họa)'}
        style={style}
        fetchPriority="high"
        draggable={false}
        onLoad={onReady}
        onError={onFailure}
      />
    </div>
  );
}
