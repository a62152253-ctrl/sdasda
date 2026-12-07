import type {
  BaseElement,
  CanvasTool,
  Point,
  ToolContext,
  ToolPointerEvent,
} from '../core/types';
import { generateElementId, generateSeed } from '../elements/BaseElement';
import { boundsCenter, getElementUnrotatedBounds, getPointsBounds } from '../geometry/Bounds';
import { rotatePoint } from '../geometry/Vector2';
import { sampleBezierSegments, simplifyPoints } from '../geometry/CurveGeometry';
import { findTopElementAt } from '../geometry/HitTest';
import { getAbsolutePoints } from '../geometry/LinearGeometry';
import { splitStrokeByEraser } from '../geometry/StrokeEngine';

const SPLITTABLE_STROKE_TYPES = new Set<BaseElement['type']>([
  'freedraw',
  'pencil',
  'pen',
  'brush',
  'marker',
  'calligraphy',
  'line',
  'arrow',
  'bezier',
]);

export class EraserTool implements CanvasTool {
  public readonly id = 'eraser';
  public readonly label = 'Eraser';
  public readonly shortcut = 'E';

  private ctx: ToolContext | null = null;
  private erasing = false;
  private trail: Point[] = [];
  private pendingDeleteIds = new Set<string>();
  private splitModified = false;
  private splitMode = false;
  private originalElements: BaseElement[] = [];
  private workingElements: BaseElement[] = [];

  activate(context: ToolContext): void {
    this.ctx = context;
    const mode = context.getAppState().currentStyle.eraserMode ?? 'whole';
    context.notifyStatus?.(
      mode === 'split'
        ? 'Gumka (Przecinanie linii): przeciągnij przez linię lub rysunek'
        : 'Gumka: przeciągnij po obiektach (Alt = precyzyjne wymazywanie fragmentu kreski)',
    );
  }

  deactivate(): void {
    this.cancel();
    this.ctx = null;
  }

  private applyPartialStrokeErase(worldX: number, worldY: number): boolean {
    if (!this.ctx) return false;
    const zoom = this.ctx.getAppState().camera.zoom;
    const radius = Math.max(10, 14 / Math.max(0.4, zoom));
    const elements = this.workingElements;
    let changed = false;
    const nextElements: BaseElement[] = [];

    for (const el of elements) {
      if (el.isDeleted || el.locked || el.layerHidden || !SPLITTABLE_STROKE_TYPES.has(el.type)) {
        nextElements.push(el);
        continue;
      }

      const rawAbsPts =
        el.type === 'bezier' && el.bezierNodes && el.bezierNodes.length >= 2
          ? sampleBezierSegments(el.x, el.y, el.bezierNodes, Boolean(el.closed), 10)
          : el.points && el.points.length >= 1
            ? getAbsolutePoints(el)
            : null;
      if (!rawAbsPts) {
        nextElements.push(el);
        continue;
      }

      const center = boundsCenter(getElementUnrotatedBounds(el));
      const absPts = el.angle ? rawAbsPts.map(p => ({ ...p, ...rotatePoint(p, center, el.angle) })) : rawAbsPts;
      const segments = splitStrokeByEraser(absPts, { x: worldX, y: worldY }, radius);
      const samePoint = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-7;
      const removedAll = segments.length === 0;
      const unchanged = segments.length === 1 && segments[0].length === absPts.length &&
        segments[0].every((p, i) => samePoint(p, absPts[i]));
      if (unchanged) { nextElements.push(el); continue; }

      changed = true;
      if (removedAll) {
        nextElements.push({ ...el, isDeleted: true, version: el.version + 1 });
        continue;
      }

      segments.forEach((rawSegPts, idx) => {
        const segPts =
          el.type === 'line' || el.type === 'arrow'
            ? simplifyPoints(rawSegPts, 0.5)
            : rawSegPts;
        const origin = segPts[0];
        const keepsStart = samePoint(rawSegPts[0], absPts[0]);
        const keepsEnd = samePoint(rawSegPts[rawSegPts.length - 1], absPts[absPts.length - 1]);
        const b = getPointsBounds(segPts);
        if (el.type === 'bezier') {
          nextElements.push({
            ...el,
            id: idx === 0 ? el.id : generateElementId(),
            type: 'freedraw',
            angle: 0,
            seed: idx === 0 ? el.seed : generateSeed(),
            x: origin.x,
            y: origin.y,
            width: b.width,
            height: b.height,
            bezierNodes: undefined,
            closed: false,
            points: segPts.map((pt) => ({
              x: pt.x - origin.x,
              y: pt.y - origin.y,
              pressure: pt.pressure ?? 0.55,
            })),
            version: el.version + 1,
          });
          return;
        }
        nextElements.push({
          ...el,
          id: idx === 0 ? el.id : generateElementId(),
          seed: idx === 0 ? el.seed : generateSeed(),
          x: origin.x,
          y: origin.y,
          width: b.width,
          height: b.height,
          angle: 0,
          startBinding: keepsStart ? el.startBinding : null,
          endBinding: keepsEnd ? el.endBinding : null,
          startArrowhead: el.type === 'arrow' && !keepsStart ? 'none' : el.startArrowhead,
          endArrowhead: el.type === 'arrow' && !keepsEnd ? 'none' : el.endArrowhead,
          points: segPts.map((pt) => ({
            x: pt.x - origin.x,
            y: pt.y - origin.y,
            pressure: pt.pressure,
          })),
          version: el.version + 1,
        });
      });
    }

    if (changed) {
      this.workingElements = nextElements;
      this.splitModified = true;
    }
    return changed;
  }

  private sampleWholeMark(worldX: number, worldY: number): void {
    if (!this.ctx) return;
    const elements = this.ctx.getElements();
    const hit = findTopElementAt(
      elements,
      { x: worldX, y: worldY },
      this.ctx.getAppState().camera.zoom,
    );
    if (hit && !hit.locked && !this.pendingDeleteIds.has(hit.id)) {
      this.pendingDeleteIds.add(hit.id);
    }
  }

  onPointerDown(event: ToolPointerEvent): void {
    if (!this.ctx) return;
    this.erasing = true;
    this.splitModified = false;
    this.pendingDeleteIds.clear();
    this.trail = [{ x: event.worldX, y: event.worldY }];

    this.splitMode = event.altKey || (this.ctx.getAppState().currentStyle.eraserMode ?? 'whole') === 'split';
    this.originalElements = this.ctx.getElements();
    this.workingElements = this.originalElements;
    if (this.splitMode) {
      this.applyPartialStrokeErase(event.worldX, event.worldY);
    } else {
      this.sampleWholeMark(event.worldX, event.worldY);
    }
    this.ctx.setEraserTrail?.(this.trail, Array.from(this.pendingDeleteIds));
  }

  onPointerMove(event: ToolPointerEvent): void {
    if (!this.ctx || !this.erasing) return;
    const prev = this.trail[this.trail.length - 1] ?? { x: event.worldX, y: event.worldY };
    const cur = { x: event.worldX, y: event.worldY };
    this.trail.push(cur);
    if (this.trail.length > 36) this.trail.shift();

    const useSplit = this.splitMode;
    const zoom = this.ctx.getAppState().camera.zoom;
    const stepSize = Math.max(4, (14 / Math.max(0.4, zoom)) * 0.45);
    const segLen = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const steps = Math.max(1, Math.min(512, Math.ceil(segLen / stepSize)));

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = prev.x + (cur.x - prev.x) * t;
      const sy = prev.y + (cur.y - prev.y) * t;
      if (useSplit) {
        this.applyPartialStrokeErase(sx, sy);
      } else {
        this.sampleWholeMark(sx, sy);
      }
    }
    this.ctx.setEraserTrail?.([...this.trail], Array.from(this.pendingDeleteIds));
  }

  onPointerUp(event?: ToolPointerEvent): void {
    if (!this.ctx || !this.erasing) return;
    if (event) this.onPointerMove(event);
    const idsToDelete = Array.from(this.pendingDeleteIds);
    this.erasing = false;
    this.trail = [];
    this.pendingDeleteIds.clear();
    this.ctx.setEraserTrail?.(null, []);

    if (this.splitModified) {
      const current = this.ctx.getElements();
      if (current.length === this.originalElements.length && current.every((el, i) => el === this.originalElements[i])) {
        this.ctx.execute({ type: 'REPLACE_ELEMENTS', payload: this.workingElements, recordHistory: true });
        this.ctx.notifyStatus?.('Wymazano fragmenty kreski');
      } else {
        this.ctx.notifyStatus?.('Scena zmieniła się podczas wymazywania — ponów gest');
      }
    } else if (idsToDelete.length > 0) {
      this.ctx.deleteElements(idsToDelete);
      this.ctx.notifyStatus?.(`Wymazano ${idsToDelete.length} obiektów`);
    }
    this.splitModified = false;
    this.originalElements = [];
    this.workingElements = [];
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.cancel();
  }

  cancel(): void {
    this.erasing = false;
    this.trail = [];
    this.pendingDeleteIds.clear();
    this.splitModified = false;
    this.originalElements = [];
    this.workingElements = [];
    this.ctx?.setEraserTrail?.(null, []);
  }
}
