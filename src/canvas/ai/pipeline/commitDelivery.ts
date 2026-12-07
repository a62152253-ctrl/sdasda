import type { CanvasEngine } from '../../core/CanvasEngine';
import type { FinalDeliveryResult } from './types';

/**
 * Commits a verified FinalDeliveryResult atomically into a live CanvasEngine
 * as a single Undo/Redo transaction.
 */
export function commitDeliveryResultToEngine(
  engine: CanvasEngine,
  delivery: FinalDeliveryResult,
): boolean {
  if (!delivery.success || delivery.cancelled || !delivery.finalElements ||
      delivery.deliveryState === 'committed' || delivery.deliveryState === 'discarded') {
    return false;
  }
  if (delivery.preparedRevision !== undefined && engine.getSceneRevision() !== delivery.preparedRevision) {
    delivery.deliveryState = 'rejected';
    delivery.error = 'Scena zmieniła się przed zatwierdzeniem. Wygeneruj zmiany ponownie.';
    return false;
  }
  const res = engine.commitAtomicScene({
    elements: delivery.finalElements,
    selectedIds: delivery.finalSelectedIds,
    camera: delivery.finalCamera,
    theme: delivery.finalTheme,
    activeTool: delivery.finalTool ?? 'select',
    label: `AI (${delivery.executedMode ?? 'deep'}): ${delivery.plan?.title ?? 'Generation'}`,
    source: 'ai',
    actorId: delivery.modelUsed,
  });
  delivery.committedToVisibleCanvas = res.committed;
  delivery.registeredSingleUndoStep = res.committed;
  delivery.deliveryState = res.committed ? 'committed' : 'rejected';
  if (!res.committed) delivery.error = res.error ?? 'Silnik nie zatwierdził zmian.';
  return res.committed;
}
