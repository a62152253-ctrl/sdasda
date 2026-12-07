import type { CameraState } from '../core/types';
import { zoomAtPoint } from './ZoomController';

/** DOM wheel deltas can be pixels, lines or pages, depending on the device. */
export function wheelDeltaPixels(deltaX:number,deltaY:number,deltaMode:number,viewportHeight:number) {
  const factor=deltaMode===1?16:deltaMode===2?Math.max(1,viewportHeight):1;
  return {deltaX:Number.isFinite(deltaX)?deltaX*factor:0,deltaY:Number.isFinite(deltaY)?deltaY*factor:0};
}
export function handleWheelCamera(
  event: {
    deltaX: number;
    deltaY: number;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    offsetX: number;
    offsetY: number;
  },
  camera: CameraState,
): CameraState {
  if (event.ctrlKey || event.metaKey) {
    if (!event.deltaY) return camera;
    const factor = event.deltaY < 0 ? 1.08 : 0.92;
    return zoomAtPoint(
      camera,
      camera.zoom * factor,
      event.offsetX,
      event.offsetY,
    );
  }

  const dx = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
  const dy = event.shiftKey && event.deltaX === 0 ? 0 : event.deltaY;

  return {
    ...camera,
    scrollX: camera.scrollX - dx,
    scrollY: camera.scrollY - dy,
  };
}
