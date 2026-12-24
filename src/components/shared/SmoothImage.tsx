import React, { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';

export interface SmoothImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'onLoad' | 'onError'> {
  /** Optional class applied to the outer wrapper (e.g., aspect ratio or absolute fill). */
  wrapperClassName?: string;
  /** Label shown in the graceful fallback state if the image fails to load. */
  fallbackLabel?: string;
  /** Disable skeleton shimmer background (e.g. for tiny thumbnails). */
  disableSkeleton?: boolean;
}

/**
 * Image component with:
 * - Shimmer skeleton while loading
 * - Smooth fade-in once decoded (including already-cached images)
 * - Branded fallback UI if the image fails to load
 */
export function SmoothImage({
  src,
  srcSet,
  alt = '',
  className = '',
  wrapperClassName = '',
  fallbackLabel,
  disableSkeleton = false,
  loading = 'lazy',
  decoding = 'async',
  ...rest
}: SmoothImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src, srcSet]);

  if (errored) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel || 'Hình ảnh không khả dụng'}
        className={`flex flex-col items-center justify-center gap-2 bg-[#162C27] text-[#C3D2CB] p-4 text-center ${wrapperClassName}`}
      >
        <ImageOff className="w-6 h-6 text-[#D4A373]/80 shrink-0" aria-hidden="true" />
        {(fallbackLabel || alt) && (
          <span className="text-xs font-medium leading-snug max-w-[16rem] line-clamp-2">
            {fallbackLabel || alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${wrapperClassName}`}>
      {!disableSkeleton && !loaded && (
        <div
          aria-hidden="true"
          className="ml-skeleton absolute inset-0 pointer-events-none"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        alt={alt}
        loading={loading}
        decoding={decoding}
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
        className={`${className} transition-opacity duration-500 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        {...rest}
      />
    </div>
  );
}
