import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw, Route, ScanLine, X } from 'lucide-react';
import { useModalBehavior } from '../../../hooks/useModalBehavior';

export function KuulaButton({
  compact = false,
  onOpen,
}: {
  compact?: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      className={compact ? 'tour-360' : 'tour-action'}
      type="button"
      aria-haspopup="dialog"
      aria-label="Vào tour 360°"
      onClick={onOpen}
    >
      <ScanLine size={20} aria-hidden="true" />
      {compact ? '360°' : 'Vào tour 360°'}
      {!compact && <ArrowUpRight size={19} aria-hidden="true" />}
    </button>
  );
}

interface KuulaViewerProps {
  url: string;
  onClose: () => void;
  onExplore?: () => void;
}

// All launch buttons share a single frame, mounted only on an explicit visit.
export function KuulaViewer({ url, onClose, onExplore }: KuulaViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [loading, setLoading] = useState(true);
  const [restart, setRestart] = useState(0);
  const close = () => dialog.current?.close();
  useModalBehavior(true, close);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label="Tour 360° Vinhomes Mỹ Lâm"
      className="tour-viewer"
      onClose={onClose}
    >
      <div className="tour-viewer-bar">
        <button type="button" aria-label="Đóng tour 360°" onClick={close}>
          <X aria-hidden="true" size={20} /> <span>Đóng</span>
        </button>
        <strong>Mỹ Lâm · 360°</strong>
        <button
          type="button"
          className="tour-restart"
          onClick={() => {
            // Kuula owns the camera. A fresh frame opens the original scene and orientation.
            setLoading(true);
            setRestart((version) => version + 1);
          }}
        >
          <RotateCcw size={16} aria-hidden="true" /> Về điểm đầu
        </button>
        {onExplore && (
          <button
            type="button"
            className="tour-explore"
            aria-label="Chọn lối đi đến các tiện ích"
            onClick={() => {
              close();
              onExplore();
            }}
          >
            <Route size={16} aria-hidden="true" /> Tiện ích
          </button>
        )}
        <a href={url} aria-label="Mở trên Kuula" target="_blank" rel="noopener noreferrer">
          <span>Mở trên </span>Kuula <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      {loading && (
        <p className="tour-loading" role="status">
          Đang mở tour 360°…
        </p>
      )}
      <iframe
        key={restart}
        onLoad={() => setLoading(false)}
        src={url}
        title="Vinhomes Mỹ Lâm · Tham quan 360° trên Kuula"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </dialog>
  );
}
