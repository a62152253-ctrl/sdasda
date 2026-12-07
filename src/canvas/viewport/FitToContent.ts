import type { BaseElement, CameraState } from '../core/types';
import { getGroupBounds } from '../geometry/Bounds';
import { clampZoom } from './CameraEngine';

export function computeFitToContentCamera(
  elements: BaseElement[],
  viewportWidth: number,
  viewportHeight: number,
  padding = 64,
): CameraState {
  const bounds = getGroupBounds(elements.filter(el => !el.isDeleted && !el.layerHidden));
  if (!bounds || ![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)) {
    return { scrollX: 0, scrollY: 0, zoom: 1 };
  }

  const availW = Math.max(100, viewportWidth - padding * 2);
  const availH = Math.max(100, viewportHeight - padding * 2);
  const zoom = clampZoom(
    Math.min(1.5, availW / Math.max(1, bounds.width), availH / Math.max(1, bounds.height)),
  );

  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;

  return {
    zoom,
    scrollX: viewportWidth / 2 - cx * zoom,
    scrollY: viewportHeight / 2 - cy * zoom,
  };
}
