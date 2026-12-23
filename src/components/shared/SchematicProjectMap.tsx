import React, { useState } from 'react';
import { Home, Maximize2, Minus, Plus } from 'lucide-react';
import { SUBDIVISIONS } from '../../data/projectData';
import type { SubdivisionId, Unit } from '../../types/realEstate';

const PIN_COORDINATES: Record<SubdivisionId, { top: string; left: string; shortLabel: string }> = {
  A: { top: '52%', left: '27%', shortLabel: 'Khu A · Ven hồ' },
  B: { top: '34%', left: '53%', shortLabel: 'Khu B · Trong rừng' },
  C: { top: '63%', left: '66%', shortLabel: 'Khu C · Đồi & Golf' },
  D: { top: '78%', left: '34%', shortLabel: 'Khu D · Mở rộng QL37' },
};

interface SchematicProjectMapProps {
  projectName: string;
  units: Unit[];
  filteredCount: number;
  modeLabel: string;
  subdivisionFilter: SubdivisionId | 'Tất cả';
  onSelectSubdivision: (next: SubdivisionId | 'Tất cả') => void;
  selectedUnit: Unit | null;
  pinDisplayMode: 'planned' | 'available';
  onOpenFullInventory?: () => void;
  footerSlot?: React.ReactNode;
}

export function SchematicProjectMap({
  projectName,
  units,
  filteredCount,
  modeLabel,
  subdivisionFilter,
  onSelectSubdivision,
  selectedUnit,
  pinDisplayMode,
  onOpenFullInventory,
  footerSlot,
}: SchematicProjectMapProps) {
  const [zoom, setZoom] = useState(1);

  return (
    <div className="relative flex-1 min-h-[440px] rounded-2xl overflow-hidden border border-[#D8CFC3] bg-[#132920] flex flex-col">
      {/* Clean SVG Architectural Schematic Background — no fabricated imagery */}
      <div
        className="absolute inset-0 transition-transform duration-300 origin-center"
        style={{ transform: `scale(${zoom})` }}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 800 500"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
        >
          <defs>
            <pattern id="schematicGrid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="rgba(244, 239, 234, 0.06)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="800" height="500" fill="#132920" />
          <rect width="800" height="500" fill="url(#schematicGrid)" />

          {/* Stylized Topographic Contours (Forest / Zone B) */}
          <path
            d="M 310 60 Q 430 40 530 105 T 690 180 Q 610 250 470 235 T 310 155 Z"
            fill="rgba(45, 106, 79, 0.28)"
            stroke="rgba(212, 163, 115, 0.28)"
            strokeWidth="1.2"
          />
          <path
            d="M 355 92 Q 445 78 518 125 T 625 178"
            fill="none"
            stroke="rgba(244, 239, 234, 0.14)"
            strokeWidth="1"
            strokeDasharray="4 5"
          />

          {/* Stylized Lake & Stream (Zone A) */}
          <path
            d="M 85 215 Q 155 165 245 190 T 340 255 Q 320 325 220 330 T 95 290 Z"
            fill="rgba(56, 142, 134, 0.34)"
            stroke="rgba(167, 224, 212, 0.42)"
            strokeWidth="1.5"
          />

          {/* Stylized Golf Hill & Fairways (Zone C) */}
          <path
            d="M 415 260 Q 535 235 660 275 Q 725 320 675 390 Q 565 425 445 385 Q 395 340 415 260 Z"
            fill="rgba(82, 140, 102, 0.22)"
            stroke="rgba(212, 163, 115, 0.35)"
            strokeWidth="1.2"
          />
          <path
            d="M 465 315 Q 545 290 620 330"
            fill="none"
            stroke="rgba(244, 239, 234, 0.18)"
            strokeWidth="2"
            strokeDasharray="6 6"
          />

          {/* Stylized Commercial Extension (Zone D) along QL37 */}
          <rect
            x="165"
            y="348"
            width="235"
            height="92"
            rx="18"
            fill="rgba(212, 163, 115, 0.14)"
            stroke="rgba(212, 163, 115, 0.45)"
            strokeWidth="1.2"
          />

          {/* Main Highway QL37 schematic axis */}
          <path
            d="M 40 432 Q 240 402 435 412 T 765 374"
            fill="none"
            stroke="#D4A373"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.78"
          />
          <text x="530" y="395" fill="rgba(244, 239, 234, 0.78)" fontSize="11" fontFamily="monospace">
            Trục Quốc lộ 37 (minh họa)
          </text>

          {/* Compass rose positioned clear of bottom overlay */}
          <g transform="translate(744, 240)" opacity="0.6">
            <circle cx="0" cy="0" r="16" fill="none" stroke="#F4EFEA" strokeWidth="1" />
            <path d="M 0 -11 L 3.5 2 L 0 -1 L -3.5 2 Z" fill="#D4A373" />
            <text x="0" y="-20" textAnchor="middle" fill="#F4EFEA" fontSize="9" fontWeight="600">
              B
            </text>
          </g>
        </svg>
      </div>

      {/* Top-left Disclaimer & Counter */}
      <div className="relative z-10 p-3.5 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
        <div className="space-y-1.5 pointer-events-auto">
          <div
            data-testid="schematic-map-disclaimer"
            className="inline-flex items-center gap-2 bg-[#0D1F18]/90 border border-[#D4A373]/40 text-[#F4EFEA] text-[11px] font-semibold px-3 py-1.5 rounded-lg"
          >
            Sơ đồ minh họa — chưa phải mặt bằng chính thức
          </div>
          <div className="block bg-[#0D1F18]/80 text-white/90 text-xs font-medium px-3 py-1.5 rounded-lg font-mono-tabular w-fit">
            {projectName} · {filteredCount} căn · {modeLabel}
          </div>
        </div>

        {/* Right Zoom Controls */}
        <div className="pointer-events-auto flex flex-col bg-white/95 rounded-xl border border-[#DFD7CC] shadow-md overflow-hidden">
          <button
            type="button"
            aria-label="Phóng to sơ đồ"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
            className="w-9 h-9 flex items-center justify-center text-[#15241F] hover:bg-[#F4EFEA] border-b border-[#EAE2D9] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Thu nhỏ sơ đồ"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
            className="w-9 h-9 flex items-center justify-center text-[#15241F] hover:bg-[#F4EFEA] border-b border-[#EAE2D9] cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Đặt lại góc nhìn"
            onClick={() => {
              setZoom(1);
              onSelectSubdivision('Tất cả');
            }}
            className="w-9 h-9 flex items-center justify-center text-[#15241F] hover:bg-[#F4EFEA] border-b border-[#EAE2D9] cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
          {onOpenFullInventory && (
            <button
              type="button"
              aria-label="Mở giỏ hàng dự án này"
              onClick={onOpenFullInventory}
              className="w-9 h-9 flex items-center justify-center text-[#15241F] hover:bg-[#F4EFEA] cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Subdivision Cluster Pins */}
      {SUBDIVISIONS.map((sub) => {
        const pos = PIN_COORDINATES[sub.id];
        const zoneUnits = units.filter((u) => u.subdivision === sub.id);
        const availCount = zoneUnits.filter((u) => u.status === 'Còn hàng').length;
        const isZoneActive = subdivisionFilter === sub.id;
        const hasSelectedUnit = selectedUnit?.subdivision === sub.id;

        return (
          <button
            key={sub.id}
            type="button"
            data-testid={`map-pin-${sub.id}`}
            onClick={() => onSelectSubdivision(isZoneActive ? 'Tất cả' : sub.id)}
            style={{ top: pos.top, left: pos.left }}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 transition-transform hover:scale-105 cursor-pointer"
          >
            <span
              className={`min-w-[54px] h-12 px-2.5 rounded-full font-mono-tabular text-[11px] font-bold flex items-center justify-center border-2 shadow-lg transition-colors ${
                isZoneActive || hasSelectedUnit
                  ? 'bg-[#D4A373] text-[#12201C] border-white'
                  : 'bg-[#1B4332] text-white border-[#D4A373]'
              }`}
            >
              {pinDisplayMode === 'planned'
                ? sub.pinAreaLabel
                : `${availCount}/${zoneUnits.length}`}
            </span>
            <span className="bg-[#0D1F18]/90 text-[#F4EFEA] text-[11px] font-semibold px-2.5 py-0.5 rounded-md whitespace-nowrap shadow">
              {pos.shortLabel}
            </span>
          </button>
        );
      })}

      {/* Optional bottom overlay slot (selected unit inspector) */}
      {footerSlot && (
        <div className="relative z-10 mt-auto p-3.5">{footerSlot}</div>
      )}
    </div>
  );
}
