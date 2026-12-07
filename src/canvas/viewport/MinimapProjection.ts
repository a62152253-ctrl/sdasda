import type { BaseElement } from '../core/types';
import { getElementBounds, getGroupBounds } from '../geometry/Bounds';

export interface MinimapViewportProjection {
  worldBounds: { minX: number; minY: number; width: number; height: number };
  scale: number;
  viewportRect: { x: number; y: number; width: number; height: number };
  items: Array<{
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
    stroke: string;
    isFrame: boolean;
    isSelected: boolean;
  }>;
}

/**
 * Projects all active elements + live camera viewport into normalized minimap widget coordinates.
 */
export function buildMinimapProjection(
  elements: BaseElement[],
  selectedIds: string[],
  camera: { scrollX: number; scrollY: number; zoom: number },
  viewportWidth: number,
  viewportHeight: number,
  minimapW = 196,
  minimapH = 124,
): MinimapViewportProjection {
  const active = elements.filter((e) => !e.isDeleted && !e.layerHidden);
  const selSet = new Set(selectedIds);
  const rawBounds = getGroupBounds(active) ?? {
    x: 0,
    y: 0,
    width: viewportWidth,
    height: viewportHeight,
  };

  const zoom = Math.max(0.05, camera.zoom);
  const viewWorldX = -camera.scrollX / zoom;
  const viewWorldY = -camera.scrollY / zoom;
  const viewWorldW = viewportWidth / zoom;
  const viewWorldH = viewportHeight / zoom;

  const minX = Math.min(rawBounds.x, viewWorldX) - 120;
  const minY = Math.min(rawBounds.y, viewWorldY) - 120;
  const maxX = Math.max(rawBounds.x + rawBounds.width, viewWorldX + viewWorldW) + 120;
  const maxY = Math.max(rawBounds.y + rawBounds.height, viewWorldY + viewWorldH) + 120;

  const worldW = Math.max(400, maxX - minX);
  const worldH = Math.max(300, maxY - minY);
  const scale = Math.min(minimapW / worldW, minimapH / worldH);

  const items = active
    .filter((e) => e.type !== 'arrow' && e.type !== 'line')
    .slice(0, 240)
    .map((el) => {
      const box = getElementBounds(el);
      return {
      id: el.id,
      x: Math.round((box.x - minX) * scale),
      y: Math.round((box.y - minY) * scale),
      width: Math.max(3, Math.round(box.width * scale)),
      height: Math.max(3, Math.round(box.height * scale)),
      fill:
        el.type === 'frame'
          ? 'rgba(99, 102, 241, 0.08)'
          : el.backgroundColor && el.backgroundColor !== 'transparent'
            ? el.backgroundColor
            : '#cbd5e1',
      stroke: el.strokeColor || '#475569',
      isFrame: el.type === 'frame',
      isSelected: selSet.has(el.id),
    }; });

  return {
    worldBounds: { minX, minY, width: worldW, height: worldH },
    scale,
    viewportRect: {
      x: Math.round((viewWorldX - minX) * scale),
      y: Math.round((viewWorldY - minY) * scale),
      width: Math.max(12, Math.round(viewWorldW * scale)),
      height: Math.max(10, Math.round(viewWorldH * scale)),
    },
    items,
  };
}
