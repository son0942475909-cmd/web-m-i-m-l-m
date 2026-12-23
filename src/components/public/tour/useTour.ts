import { useCallback, useEffect, useRef, useState } from 'react';
import { photoSrcSet } from '../../../data/myLamPhotos';
import { breadcrumbs, findStop, overview, stopLink, tour360Link, type Stop } from './itinerary';

interface Scene {
  stop: Stop;
  previous?: { image: string; position: string; transform: string };
  origin?: string;
  reverse?: boolean;
}

const center = '50% 50%';

// Keep site anchors, direct links and browser Back/Forward working together.
export function useTour(enabled: boolean) {
  const stage = useRef<HTMLElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const origin = useRef(center);
  const [scene, setScene] = useState<Scene>(() => ({
    stop: enabled ? findStop(window.location.hash) : overview,
  }));
  const [viewing, setViewing] = useState(window.location.hash === tour360Link);
  const [zoom, setZoom] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState('');

  const exitFullscreen = useCallback(async () => {
    if (document.fullscreenElement === stage.current && document.fullscreenElement) {
      await document.exitFullscreen();
    }
  }, []);

  const toggleFullscreen = async () => {
    try {
      setNotice('');
      if (fullscreen) await exitFullscreen();
      else await stage.current?.requestFullscreen();
    } catch {
      setNotice('Trình duyệt chưa cho phép mở toàn màn hình.');
    }
  };

  useEffect(() => {
    const element = stage.current!;
    const sync = () => setFullscreen(document.fullscreenElement === element);
    document.addEventListener('fullscreenchange', sync);
    // Floating contact buttons should not cover the controls of a reordered scene.
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.visible = String(entry.isIntersecting);
    });
    observer.observe(element);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let request = 0;
    let timer: number | undefined;
    const sync = () => {
      const ticket = ++request;
      window.clearTimeout(timer);
      const hash = window.location.hash;
      const isVisit = enabled && hash.startsWith('#tham-quan/');
      const focus = origin.current;
      origin.current = center;
      setLoading(false);
      setViewing(hash === tour360Link);
      if (hash === tour360Link) return;
      if (!isVisit && enabled && hash && hash !== '#top' && hash !== '#tham-quan') return;

      if (isVisit) {
        if (!document.fullscreenElement) {
          stage.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
        stage.current?.focus({ preventScroll: true });
      }
      const next = isVisit ? findStop(hash) : overview;
      setZoom(false);
      if (stage.current?.dataset.stop === next.id) return;

      const arrive = () => {
        if (ticket !== request) return;
        request++;
        window.clearTimeout(timer);
        setLoading(false);
        setFailure(false);
        const photo = image.current;
        const previous =
          photo?.naturalWidth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? {
                image: photo.getAttribute('src')!,
                position: photo.style.objectPosition,
                transform: photo.style.transform,
              }
            : undefined;
        setScene((current) => ({
          previous,
          stop: next,
          reverse: Boolean(previous) && breadcrumbs(current.stop).includes(next),
          origin: focus,
        }));
      };
      // Warm the next image. A slow or broken asset must never block the way back.
      const incoming = new Image();
      incoming.sizes = '100vw';
      incoming.srcset = photoSrcSet(next.image) ?? '';
      incoming.src = next.image;
      if (incoming.complete) {
        arrive();
        return;
      }
      setLoading(true);
      timer = window.setTimeout(arrive, 2500);
      incoming.decode().then(arrive, arrive);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => {
      request++;
      window.clearTimeout(timer);
      window.removeEventListener('hashchange', sync);
    };
  }, [enabled]);

  function visit(next: Stop, target?: HTMLElement) {
    if (window.location.hash === stopLink(next)) {
      setZoom(false);
      if (!document.fullscreenElement) stage.current?.scrollIntoView({ behavior: 'instant' });
      stage.current?.focus({ preventScroll: true });
      return;
    }
    const bounds = image.current?.parentElement?.getBoundingClientRect();
    const pin = target?.getBoundingClientRect();
    if (bounds && pin) {
      const x = (pin.left + pin.width / 2 - bounds.left) / bounds.width;
      const y = (pin.top + pin.height / 2 - bounds.top) / bounds.height;
      origin.current = `${x * 100}% ${y * 100}%`;
    }
    window.location.hash = stopLink(next);
  }

  function closeViewer() {
    setViewing(false);
    // A shared 360° link must not reopen the viewer after closing and refreshing.
    if (window.location.hash === tour360Link) {
      history.replaceState(history.state, '', stopLink(scene.stop));
    }
  }

  function finishTransition() {
    setScene((current) => (current.previous ? { stop: current.stop } : current));
  }

  return {
    stage,
    image,
    scene,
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
    finishTransition,
    viewing,
    openViewer: () => setViewing(true),
    closeViewer,
  };
}
