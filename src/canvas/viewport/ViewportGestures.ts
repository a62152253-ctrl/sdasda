import type { CameraState, Point } from '../core/types';
import { zoomAtPoint } from './ZoomController';

export class ViewportGestures {
  private pointers = new Map<number, Point>();
  private lastPinchDist: number | null = null;
  private lastMid: Point | null = null;

  trackDown(pointerId: number, x: number, y: number): void {
    this.pointers.set(pointerId, { x, y });
    if (this.pointers.size === 2) {
      const [a, b] = Array.from(this.pointers.values());
      this.lastPinchDist = Math.hypot(b.x - a.x, b.y - a.y);
      this.lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  }

  trackMove(
    pointerId: number,
    x: number,
    y: number,
    camera: CameraState,
  ): CameraState | null {
    if (!this.pointers.has(pointerId)) return null;
    this.pointers.set(pointerId, { x, y });

    if (this.pointers.size === 2) {
      const [a, b] = Array.from(this.pointers.values());
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      if (this.lastPinchDist && this.lastPinchDist > 0) {
        const ratio = dist / this.lastPinchDist;
        const previous = this.lastMid ?? { x: midX, y: midY };
        const next = zoomAtPoint(camera, camera.zoom * ratio, previous.x, previous.y);
        this.lastPinchDist = dist;
        this.lastMid = { x: midX, y: midY };
        return { ...next, scrollX: next.scrollX + midX - previous.x, scrollY: next.scrollY + midY - previous.y };
      }
      this.lastPinchDist = dist;
      this.lastMid = { x: midX, y: midY };
    }
    return null;
  }

  trackUp(pointerId: number): void {
    this.pointers.delete(pointerId);
    if (this.pointers.size === 2) {
      const [a, b] = Array.from(this.pointers.values());
      this.lastPinchDist = Math.hypot(b.x - a.x, b.y - a.y);
      this.lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    } else {
      this.lastPinchDist = null;
      this.lastMid = null;
    }
  }

  reset(): void {
    this.pointers.clear();
    this.lastPinchDist = null;
    this.lastMid = null;
  }

  getActivePointerCount(): number {
    return this.pointers.size;
  }
}
