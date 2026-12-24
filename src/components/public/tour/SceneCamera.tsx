import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { cameraSource, type TourView } from './itinerary';

type Props = {
  image: RefObject<HTMLImageElement | null>;
  view: TourView;
  zoom: number;
  saveData: boolean;
  avifSrcSet?: string;
  onZoom: (zoom: number) => void;
  onFailure: () => void;
  onReady: () => void;
};

const clamp = (v: number) => Math.max(0, Math.min(v, 100));
type Point = { x: number; y: number };

export function SceneCamera({ image, view, saveData, avifSrcSet, zoom, onZoom, onFailure, onReady }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const pinch = useRef({ distance: 0, zoom: 1 });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const [point, setPoint] = useState({ x: view.focus, y: view.focusY ?? 50 });
  const source = cameraSource(view, saveData, zoom > 1);
  const scale = (view.scale ?? 1) * zoom;

  useEffect(() => {
    if (zoom !== 1) return;
    const y = view.focusY ?? 50;
    setPoint((point) => point.x === view.focus && point.y === y ? point : { x: view.focus, y });
  }, [zoom, view]);

  // Allow trackpad pinch (ctrlKey) or wheel zoom while already zoomed, without hijacking normal page scroll.
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey && zoomRef.current <= 1) return;
      event.preventDefault();
      const delta = -event.deltaY * (event.ctrlKey || event.metaKey ? 0.008 : 0.0025);
      const next = Math.round(Math.min(3, Math.max(1, zoomRef.current + delta)) * 20) / 20;
      onZoom(next);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [onZoom]);

  // Both the cover crop and the transform pivot follow this normalized position.
  // The sum of their travel is the surplus width/height of the scaled photo.
  const pan = (dx: number, dy: number) => {
    const img = image.current;
    if (!img?.naturalWidth) return;
    const { clientWidth: w, clientHeight: h, naturalWidth, naturalHeight } = img;
    const cover = Math.max(w / naturalWidth, h / naturalHeight) * scale;
    const excessX = naturalWidth * cover - w;
    const excessY = naturalHeight * cover - h;
    setPoint((p) => ({
      x: excessX > 1 ? clamp(p.x - (dx * 100) / excessX) : p.x,
      y: excessY > 1 ? clamp(p.y - (dy * 100) / excessY) : p.y,
    }));
  };

  function distance() {
    const [a, b] = pointers.current.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function start(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || pointers.current.size >= (zoom > 1 ? 2 : 1)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    if (pointers.current.size === 2) pinch.current = { distance: distance(), zoom };
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const ratio = distance() / Math.max(1, pinch.current.distance);
      onZoom(Math.min(3, Math.max(1, pinch.current.zoom * ratio)));
    } else {
      pan(e.clientX - last.x, e.clientY - last.y);
    }
  }

  const position = `${point.x}% ${point.y}%`;
  return (
    <div
      ref={containerRef}
      role="group"
      className="tour-pan"
      tabIndex={0}
      aria-label="Kéo ảnh hoặc dùng các phím mũi tên để nhìn quanh. Nhấn Enter để đổi độ phóng."
      onPointerDown={start}
      onPointerMove={move}
      onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
      onDoubleClick={() => onZoom(zoom > 1 ? 1 : 2)}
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
        } else if (e.key === 'Enter') {
          onZoom(zoom > 1 ? 1 : 2);
        }
      }}
    >
      <picture>
        {avifSrcSet && <source type="image/avif" srcSet={avifSrcSet} sizes={source.sizes} />}
        <img
          ref={image}
          {...source}
          width={2000}
          height={Math.round(2000 / view.aspect)}
          alt={view.visual === 'anh-chup' ? view.alt : view.alt + ' (minh họa)'}
          style={{ objectPosition: position, transformOrigin: position, transform: `scale(${scale})` }}
          fetchPriority="high"
          draggable={false}
          onLoad={onReady}
          onError={onFailure}
        />
      </picture>
    </div>
  );
}
