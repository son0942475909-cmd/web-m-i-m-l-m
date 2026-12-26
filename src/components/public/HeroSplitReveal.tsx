import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, MoveHorizontal, Sun } from 'lucide-react';
import { MY_LAM_PHOTOS } from '../../data/myLamPhotos';
import { OVERVIEW_NIGHT_PHOTO } from '../../data/myLamNightPhotos';

interface HeroSplitRevealProps {
  /** Global public Day/Night state; nudges default split while staying draggable. */
  isNight: boolean;
  /** Optional callback to sync explicit global theme when clicking Day/Night quick pills. */
  onQuickThemeSelect?: (mode: 'light' | 'dark') => void;
}

const MIN_SPLIT = 6;
const MAX_SPLIT = 94;
const clampSplit = (value: number) => Math.max(MIN_SPLIT, Math.min(MAX_SPLIT, value));

export function HeroSplitReveal({ isNight, onQuickThemeSelect }: HeroSplitRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [splitPercent, setSplitPercent] = useState<number>(isNight ? 24 : 56);

  // When global Day/Night toggle changes, smoothly bias the split reveal
  // while keeping both sides visible and fully draggable.
  useEffect(() => {
    setSplitPercent(isNight ? 24 : 56);
  }, [isNight]);

  const updateFromClientX = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(clampSplit(raw));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 5;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSplitPercent((v) => clampSplit(v - step));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSplitPercent((v) => clampSplit(v + step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSplitPercent(MIN_SPLIT);
    } else if (e.key === 'End') {
      e.preventDefault();
      setSplitPercent(MAX_SPLIT);
    }
  };

  const day = MY_LAM_PHOTOS.overview;
  const night = OVERVIEW_NIGHT_PHOTO;
  const objectPos = '38% 10%';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none"
      data-testid="hero-split-reveal"
    >
      {/* Daytime base layer */}
      <div className="ml-split-layer">
        <img
          src={day.src}
          srcSet={day.srcSet}
          sizes="100vw"
          width={day.width}
          height={day.height}
          alt="Phối cảnh tổng thể Vinhomes Mỹ Lâm 540 ha ban ngày"
          style={{ objectPosition: objectPos }}
          fetchPriority="high"
          draggable={false}
        />
      </div>

      {/* Nighttime (@nighttime) clipped overlay layer */}
      <div
        className="ml-split-layer ml-split-night"
        style={{
          clipPath: `inset(0 0 0 ${splitPercent}%)`,
          transition: draggingRef.current ? 'none' : 'clip-path 0.28s cubic-bezier(.22,1,.36,1)',
        }}
      >
        <img
          src={night.src}
          srcSet={night.srcSet}
          sizes="100vw"
          width={night.width}
          height={night.height}
          alt="Phối cảnh tổng thể Vinhomes Mỹ Lâm 540 ha ban đêm khoáng nóng"
          style={{ objectPosition: objectPos }}
          fetchPriority="high"
          draggable={false}
        />
      </div>

      {/* Subtle corner quick-compare pills */}
      <div className="ml-split-pills">
        <button
          type="button"
          className="ml-split-pill cursor-pointer"
          data-active={splitPercent >= 70}
          onClick={() => {
            setSplitPercent(84);
            onQuickThemeSelect?.('light');
          }}
        >
          <Sun size={13} aria-hidden="true" />
          Ban ngày
        </button>
        <button
          type="button"
          className="ml-split-pill cursor-pointer"
          data-active={splitPercent <= 30}
          onClick={() => {
            setSplitPercent(16);
            onQuickThemeSelect?.('dark');
          }}
        >
          <Moon size={13} aria-hidden="true" />
          Đêm khoáng nóng
        </button>
      </div>

      {/* Accessible draggable split divider handle */}
      <div
        role="slider"
        tabIndex={0}
        data-testid="hero-split-slider"
        aria-label="Kéo so sánh phối cảnh Ngày và Đêm trên tổng thể 540 ha"
        aria-valuemin={MIN_SPLIT}
        aria-valuemax={MAX_SPLIT}
        aria-valuenow={Math.round(splitPercent)}
        className="ml-split-handle"
        style={{
          left: `${splitPercent}%`,
          transition: draggingRef.current ? 'none' : 'left 0.28s cubic-bezier(.22,1,.36,1)',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        <span className="ml-split-knob" aria-hidden="true">
          <MoveHorizontal size={20} />
        </span>
      </div>
    </div>
  );
}
