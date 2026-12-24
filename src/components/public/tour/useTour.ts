import { useCallback, useEffect, useRef, useState } from 'react';
import { cameraSource, findView, sequence, stopLink, tour360Link, views, type Stop, type TourView } from './itinerary';

interface Scene {
  view: TourView;
  previous?: { image: string; position: string; transform: string };
  origin?: string;
  reverse?: boolean;
}

const center = '50% 50%';
const settingsKey = 'my-lam.tour.settings';
export const durations = [4, 7, 12];
const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
export const defaults = { motion: true, pins: true, seconds: 7, saveData: Boolean(connection?.saveData) };

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) ?? '{}');
    return {
      motion: saved.motion !== false,
      saveData: typeof saved.saveData === 'boolean' ? saved.saveData : defaults.saveData,
      pins: saved.pins !== false,
      seconds: durations.includes(saved.seconds) ? Number(saved.seconds) : defaults.seconds,
    };
  } catch {
    return defaults;
  }
}

function preload(view: TourView, priority: 'low' | 'high', saveData: boolean) {
  const source = cameraSource(view, saveData);
  const photo = new Image();
  photo.fetchPriority = priority;
  if (source.sizes) photo.sizes = source.sizes;
  if (source.srcSet) photo.srcset = source.srcSet;
  photo.src = source.src;
  return photo;
}

export function useTour(enabled: boolean) {
  const stage = useRef<HTMLElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const origin = useRef(center);
  const [scene, setScene] = useState<Scene>(() => ({
    view: enabled ? findView(window.location.hash) : views[0],
  }));
  const [target, setTarget] = useState(scene.view);
  const [viewing, setViewing] = useState(window.location.hash === tour360Link);
  const [zoom, setZoom] = useState(1);
  const [failure, setFailure] = useState(false);
  const [retryView, setRetryView] = useState<TourView | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState('');
  const [settings, setSettings] = useState(readSettings);
  const [playing, setPlaying] = useState(false);
  const loading = target !== scene.view;
  const playlist = sequence(scene.view);
  const following = playlist[playlist.indexOf(scene.view) + 1];

  useEffect(() => {
    try {
      localStorage.setItem(settingsKey, JSON.stringify(settings));
    } catch {
      // Private browsing may only allow changes for this session.
    }
  }, [settings]);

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
    const pause = () => setPlaying(false);
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('visibilitychange', pause);
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.visible = String(entry.isIntersecting);
      if (entry.intersectionRatio < 0.5) pause();
    }, { threshold: [0, 0.5] });
    observer.observe(element);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('visibilitychange', pause);
      observer.disconnect();
    };
  }, []);

  // Manual visits leave a history entry. Playback never scrolls the page or takes focus.
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash;
      const isVisit = enabled && hash.startsWith('#tham-quan/');
      setPlaying(false);
      setRetryView(null);
      setNotice('');
      setViewing(hash === tour360Link);
      if (hash === tour360Link) {
        setTarget(findView(stage.current?.dataset.view ?? ''));
        return;
      }
      if (!isVisit && enabled && hash && hash !== '#top' && hash !== '#tham-quan') {
        setTarget((current) => findView(stage.current?.dataset.view ?? current.hash));
        return;
      }
      if (isVisit) {
        if (!document.fullscreenElement) {
          stage.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
        if (!document.activeElement?.closest('.tour-dock, .tour-angles')) {
          stage.current?.focus({ preventScroll: true });
        }
      }
      setZoom(1);
      setTarget(isVisit ? findView(hash) : views[0]);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [enabled]);

  // Commit the decoded image and its controls together. Ignore superseded requests.
  useEffect(() => {
    if (!loading) return;
    let active = true;
    if (target.image === scene.view.image) {
      origin.current = center;
      setScene({ view: target });
      return;
    }
    const incoming = preload(target, 'high', settings.saveData);
    const arrive = () => {
      if (!active) return;
      active = false;
      window.clearTimeout(timer);
      const photo = image.current;
      const previous = photo?.naturalWidth && settings.motion &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? {
            image: photo.currentSrc,
            position: photo.style.objectPosition,
            transform: photo.style.transform,
          }
        : undefined;
      setFailure(false);
      setScene({
        view: target,
        previous,
        origin: origin.current,
        reverse: playlist.includes(target) && playlist.indexOf(target) < playlist.indexOf(scene.view),
      });
      origin.current = center;
    };
    // Never replace a usable photo with an empty stage on a slow connection.
    const fail = () => {
      if (!active) return;
      active = false;
      window.clearTimeout(timer);
      setPlaying(false);
      setRetryView(target);
      setTarget(scene.view);
      origin.current = center;
      if (location.hash === target.hash) {
        history.replaceState(history.state, '', scene.view.hash);
      }
    };
    const timer = window.setTimeout(fail, 12000);
    incoming.decode().then(arrive, fail);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loading, target, scene.view, settings.motion, settings.saveData, playlist]);

  useEffect(() => {
    if (!enabled || loading || !following || viewing || failure) return;
    if (settings.saveData) return;
    const timer = window.setTimeout(() => {
      if (stage.current?.dataset.visible === 'true') preload(following, 'low', false);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [enabled, loading, following, viewing, failure, settings.saveData]);

  useEffect(() => {
    if (!playing || loading) return;
    if (!enabled || !following || failure || viewing) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      if (document.hidden || document.querySelector('dialog[open], [aria-modal="true"]')) {
        setPlaying(false);
        return;
      }
      history.replaceState(history.state, '', following.hash);
      setTarget(following);
    }, settings.seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [enabled, playing, loading, following, settings.seconds, failure, viewing]);

  function togglePlay() {
    if (!playing) {
      setZoom(1);
      setRetryView(null);
      if (!following) {
        history.replaceState(history.state, '', playlist[0].hash);
        setTarget(playlist[0]);
      }
    }
    setPlaying(!playing);
  }

  function visit(next: Stop | TourView, pin?: HTMLElement) {
    setPlaying(false);
    const hash = 'hash' in next ? next.hash : stopLink(next);
    if (window.location.hash === hash) {
      setZoom(1);
      return;
    }
    const bounds = stage.current?.getBoundingClientRect();
    const point = pin?.getBoundingClientRect();
    origin.current = center;
    if (bounds && point) {
      const x = (point.left + point.width / 2 - bounds.left) / bounds.width;
      const y = (point.top + point.height / 2 - bounds.top) / bounds.height;
      origin.current = `${x * 100}% ${y * 100}%`;
    }
    window.location.hash = hash;
  }

  function closeViewer() {
    setViewing(false);
    if (window.location.hash === tour360Link) {
      history.replaceState(history.state, '', scene.view.hash);
    }
  }

  function finishTransition() {
    setScene((current) => current.previous ? { view: current.view } : current);
  }

  return {
    stage, image, scene, target, zoom, setZoom, loading, failure, setFailure, fullscreen,
    visit, toggleFullscreen, exitFullscreen, notice, finishTransition, viewing,
    openViewer: () => setViewing(true),
    closeViewer, settings, setSettings, playing, togglePlay, retryView, pause: () => setPlaying(false),
  };
}
