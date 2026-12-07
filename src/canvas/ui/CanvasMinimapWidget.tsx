import { useMemo, useRef } from 'react';
import type { BaseElement, CameraState, ThemeMode } from '../core/types';
import { buildMinimapProjection } from '../rendering/ThemeAndPaletteEngine';

interface CanvasMinimapWidgetProps {
  visible: boolean;
  theme: ThemeMode;
  elements: BaseElement[];
  selectedIds: string[];
  camera: CameraState;
  viewportWidth: number;
  viewportHeight: number;
  onPanToWorldPoint: (worldX: number, worldY: number) => void;
  onToggleHide?: () => void;
}

export function CanvasMinimapWidget({
  visible,
  theme,
  elements,
  selectedIds,
  camera,
  viewportWidth,
  viewportHeight,
  onPanToWorldPoint,
  onToggleHide,
}: CanvasMinimapWidgetProps) {
  const dragRef = useRef<{ pointerId: number; minX: number; minY: number; scale: number } | null>(null);
  const width = 188;
  const height = 116;

  const proj = useMemo(
    () =>
      visible
        ? buildMinimapProjection(
            elements,
            selectedIds,
            camera,
            viewportWidth,
            viewportHeight,
            width,
            height,
          )
        : null,
    [visible, elements, selectedIds, camera, viewportWidth, viewportHeight],
  );

  if (!visible || !proj) return null;

  const isDark = theme === 'dark';

  const panAt = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const lx = Math.max(0, Math.min(width, (e.clientX - rect.left) * width / rect.width));
    const ly = Math.max(0, Math.min(height, (e.clientY - rect.top) * height / rect.height));
    onPanToWorldPoint(drag.minX + lx / drag.scale, drag.minY + ly / drag.scale);
  };

  return (
    <div
      className={`fixed bottom-14 right-3 z-30 hidden overflow-hidden rounded-xl border shadow-xl backdrop-blur-md sm:block ${
        isDark
          ? 'border-slate-700 bg-slate-900/90 text-slate-200'
          : 'border-slate-200 bg-white/92 text-slate-700'
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-400/15 px-2.5 py-1 text-[10px] font-semibold">
        <span>Minimapa ({proj.items.length})</span>
        {onToggleHide && (
          <button
            type="button"
            onClick={onToggleHide}
            title="Ukryj minimapę"
            className="opacity-60 hover:opacity-100"
          >
            ✕
          </button>
        )}
      </div>

      <svg
        width={width}
        height={height}
        role="group"
        aria-label="Minimapa — przeciągnij lub użyj strzałek, aby przesunąć widok"
        tabIndex={0}
        onPointerDown={(e) => {
          if (e.button !== 0 || dragRef.current) return;
          dragRef.current = { pointerId: e.pointerId, minX: proj.worldBounds.minX, minY: proj.worldBounds.minY, scale: proj.scale };
          e.currentTarget.setPointerCapture(e.pointerId);
          panAt(e);
        }}
        onPointerMove={panAt}
        onPointerUp={(e) => { if (dragRef.current?.pointerId === e.pointerId) dragRef.current = null; }}
        onPointerCancel={(e) => { if (dragRef.current?.pointerId === e.pointerId) dragRef.current = null; }}
        onLostPointerCapture={() => { dragRef.current = null; }}
        onKeyDown={(e) => {
          const delta = ({ ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] } as Record<string, number[]>)[e.key];
          if (!delta) return;
          e.preventDefault(); e.stopPropagation();
          const zoom = Math.max(0.05, camera.zoom);
          onPanToWorldPoint((-camera.scrollX + viewportWidth/2 + delta[0]*80)/zoom, (-camera.scrollY + viewportHeight/2 + delta[1]*80)/zoom);
        }}
        className="block touch-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-indigo-500"
      >
        {proj.items.map((item) => (
          <rect
            key={item.id}
            x={item.x}
            y={item.y}
            width={item.width}
            height={item.height}
            rx={1.5}
            fill={item.fill}
            stroke={item.isSelected ? '#6366f1' : item.stroke}
            strokeWidth={item.isSelected ? 1.5 : 0.7}
            strokeDasharray={item.isFrame ? '3 2' : undefined}
          />
        ))}

        <rect
          x={proj.viewportRect.x}
          y={proj.viewportRect.y}
          width={proj.viewportRect.width}
          height={proj.viewportRect.height}
          rx={2}
          fill="rgba(99, 102, 241, 0.12)"
          stroke="#6366f1"
          strokeWidth={1.5}
        />
      </svg>
    </div>
  );
}
