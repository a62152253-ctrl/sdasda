import { deepCloneElement } from '../elements/BaseElement';
import type { BaseElement } from './types';

export interface HistorySnapshot {
  elements: BaseElement[];
  selectedIds: string[];
  label?: string;
  timestamp?: number;
}

export interface HistoryMetrics {
  undoDepth: number;
  redoDepth: number;
  checkpointCount: number;
  deltaCount: number;
  totalStoredElementClones: number;
}

interface InternalCheckpointEntry {
  kind: 'checkpoint';
  elements: BaseElement[];
  selectedIds: string[];
  label?: string;
  timestamp: number;
}

interface InternalDeltaEntry {
  kind: 'delta';
  upserts: BaseElement[];
  removedIds: string[];
  orderedIds?: string[];
  selectedIds: string[];
  label?: string;
  timestamp: number;
}

type InternalHistoryEntry = InternalCheckpointEntry | InternalDeltaEntry;

const CHECKPOINT_INTERVAL = 50;

export function cloneElementsForHistory(elements: BaseElement[]): BaseElement[] {
  return elements.map((el) => deepCloneElement(el));
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
      a.every((value, i) => sameValue(value, b[i]));
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left).filter(key => left[key] !== undefined);
  return keys.length === Object.keys(right).filter(key => right[key] !== undefined).length &&
    keys.every(key => Object.prototype.hasOwnProperty.call(right, key) && sameValue(left[key], right[key]));
}

function quickElementEqual(a: BaseElement, b: BaseElement): boolean {
  return sameValue(a, b);
}

function sameOrder(a: BaseElement[], b: BaseElement[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id) return false;
  }
  return true;
}

function buildDeltaEntry(
  prevState: BaseElement[],
  nextSnapshot: HistorySnapshot,
): InternalDeltaEntry {
  const prevMap = new Map<string, BaseElement>(prevState.map((el) => [el.id, el]));
  const nextIds = new Set<string>();
  const upserts: BaseElement[] = [];

  for (const el of nextSnapshot.elements) {
    nextIds.add(el.id);
    const prev = prevMap.get(el.id);
    if (!prev || !quickElementEqual(prev, el)) {
      upserts.push(deepCloneElement(el));
    }
  }

  const removedIds: string[] = [];
  for (const prev of prevState) {
    if (!nextIds.has(prev.id)) {
      removedIds.push(prev.id);
    }
  }

  const orderChanged = !sameOrder(prevState, nextSnapshot.elements);

  return {
    kind: 'delta',
    upserts,
    removedIds,
    orderedIds: orderChanged ? nextSnapshot.elements.map((e) => e.id) : undefined,
    selectedIds: [...nextSnapshot.selectedIds],
    label: nextSnapshot.label,
    timestamp: nextSnapshot.timestamp ?? Date.now(),
  };
}

function materializeStackAt(
  stack: InternalHistoryEntry[],
  index: number,
  fallbackBase?: BaseElement[],
): BaseElement[] {
  let checkpointIdx = -1;
  for (let i = index; i >= 0; i--) {
    if (stack[i].kind === 'checkpoint') {
      checkpointIdx = i;
      break;
    }
  }

  const workingMap = new Map<string, BaseElement>();
  let orderedIds: string[] = [];

  const applyDelta = (delta: InternalDeltaEntry): void => {
    for (const remId of delta.removedIds) {
      workingMap.delete(remId);
    }
    for (const up of delta.upserts) {
      const existed = workingMap.has(up.id);
      workingMap.set(up.id, deepCloneElement(up));
      if (!existed && !delta.orderedIds) {
        orderedIds.push(up.id);
      }
    }
    if (delta.orderedIds) {
      orderedIds = [...delta.orderedIds];
    } else if (delta.removedIds.length > 0) {
      const remSet = new Set(delta.removedIds);
      orderedIds = orderedIds.filter((id) => !remSet.has(id));
    }
  };

  if (checkpointIdx >= 0) {
    const cp = stack[checkpointIdx] as InternalCheckpointEntry;
    for (const el of cp.elements) {
      workingMap.set(el.id, deepCloneElement(el));
      orderedIds.push(el.id);
    }
    for (let i = checkpointIdx + 1; i <= index; i++) {
      applyDelta(stack[i] as InternalDeltaEntry);
    }
  } else if (fallbackBase) {
    for (const el of fallbackBase) {
      workingMap.set(el.id, deepCloneElement(el));
      orderedIds.push(el.id);
    }
    for (let i = 0; i <= index; i++) {
      applyDelta(stack[i] as InternalDeltaEntry);
    }
  }

  return orderedIds
    .map((id) => workingMap.get(id))
    .filter((el): el is BaseElement => Boolean(el));
}

export class HistoryManager {
  private undoStack: InternalHistoryEntry[] = [];
  private redoStack: InternalHistoryEntry[] = [];
  private lastUndoMaterialized: BaseElement[] | null = null;
  private lastRedoMaterialized: BaseElement[] | null = null;
  private readonly maxEntries = 150;

  push(snapshot: HistorySnapshot): void {
    const useCheckpoint =
      this.undoStack.length === 0 ||
      this.lastUndoMaterialized === null ||
      this.undoStack.length % CHECKPOINT_INTERVAL === 0;

    if (useCheckpoint) {
      const cloned = cloneElementsForHistory(snapshot.elements);
      this.undoStack.push({
        kind: 'checkpoint',
        elements: cloned,
        selectedIds: [...snapshot.selectedIds],
        label: snapshot.label,
        timestamp: snapshot.timestamp ?? Date.now(),
      });
      this.lastUndoMaterialized = cloned;
    } else {
      const delta = buildDeltaEntry(this.lastUndoMaterialized!, snapshot);
      this.undoStack.push(delta);
      this.lastUndoMaterialized = materializeStackAt(
        this.undoStack,
        this.undoStack.length - 1,
      );
    }

    if (this.undoStack.length > this.maxEntries) {
      const evicted = this.undoStack.shift();
      if (this.undoStack.length > 0 && this.undoStack[0].kind !== 'checkpoint') {
        const baseForShift =
          evicted && evicted.kind === 'checkpoint' ? evicted.elements : undefined;
        const reconstructed = materializeStackAt(this.undoStack, 0, baseForShift);
        const first = this.undoStack[0];
        this.undoStack[0] = {
          kind: 'checkpoint',
          elements: reconstructed,
          selectedIds: [...first.selectedIds],
          label: first.label,
          timestamp: first.timestamp,
        };
      }
    }

    this.redoStack = [];
    this.lastRedoMaterialized = null;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  peekUndoLabel(): string | undefined {
    return this.undoStack[this.undoStack.length - 1]?.label;
  }

  peekRedoLabel(): string | undefined {
    return this.redoStack[this.redoStack.length - 1]?.label;
  }

  getUndoDepth(): number {
    return this.undoStack.length;
  }

  getRedoDepth(): number {
    return this.redoStack.length;
  }

  getMetrics(): HistoryMetrics {
    let checkpointCount = 0;
    let deltaCount = 0;
    let totalStoredElementClones = 0;

    for (const stack of [this.undoStack, this.redoStack]) {
      for (const entry of stack) {
        if (entry.kind === 'checkpoint') {
          checkpointCount += 1;
          totalStoredElementClones += entry.elements.length;
        } else {
          deltaCount += 1;
          totalStoredElementClones += entry.upserts.length;
        }
      }
    }

    return {
      undoDepth: this.undoStack.length,
      redoDepth: this.redoStack.length,
      checkpointCount,
      deltaCount,
      totalStoredElementClones,
    };
  }

  undo(current: HistorySnapshot): HistorySnapshot | null {
    if (this.undoStack.length === 0) return null;
    const topIdx = this.undoStack.length - 1;
    const topEntry = this.undoStack[topIdx];
    const restoredElements = materializeStackAt(this.undoStack, topIdx);

    this.undoStack.pop();
    this.lastUndoMaterialized =
      this.undoStack.length > 0
        ? materializeStackAt(this.undoStack, this.undoStack.length - 1)
        : null;

    if (
      this.redoStack.length === 0 ||
      !this.lastRedoMaterialized ||
      this.redoStack.length % CHECKPOINT_INTERVAL === 0
    ) {
      const cloned = cloneElementsForHistory(current.elements);
      this.redoStack.push({
        kind: 'checkpoint',
        elements: cloned,
        selectedIds: [...current.selectedIds],
        label: topEntry.label,
        timestamp: Date.now(),
      });
      this.lastRedoMaterialized = cloned;
    } else {
      const delta = buildDeltaEntry(this.lastRedoMaterialized, {
        ...current,
        label: topEntry.label,
        timestamp: Date.now(),
      });
      this.redoStack.push(delta);
      this.lastRedoMaterialized = materializeStackAt(
        this.redoStack,
        this.redoStack.length - 1,
      );
    }

    return {
      elements: restoredElements,
      selectedIds: [...topEntry.selectedIds],
      label: topEntry.label,
      timestamp: topEntry.timestamp,
    };
  }

  redo(current: HistorySnapshot): HistorySnapshot | null {
    if (this.redoStack.length === 0) return null;
    const topIdx = this.redoStack.length - 1;
    const topEntry = this.redoStack[topIdx];
    const restoredElements = materializeStackAt(this.redoStack, topIdx);

    this.redoStack.pop();
    this.lastRedoMaterialized =
      this.redoStack.length > 0
        ? materializeStackAt(this.redoStack, this.redoStack.length - 1)
        : null;

    if (
      this.undoStack.length === 0 ||
      !this.lastUndoMaterialized ||
      this.undoStack.length % CHECKPOINT_INTERVAL === 0
    ) {
      const cloned = cloneElementsForHistory(current.elements);
      this.undoStack.push({
        kind: 'checkpoint',
        elements: cloned,
        selectedIds: [...current.selectedIds],
        label: topEntry.label,
        timestamp: Date.now(),
      });
      this.lastUndoMaterialized = cloned;
    } else {
      const delta = buildDeltaEntry(this.lastUndoMaterialized, {
        ...current,
        label: topEntry.label,
        timestamp: Date.now(),
      });
      this.undoStack.push(delta);
      this.lastUndoMaterialized = materializeStackAt(
        this.undoStack,
        this.undoStack.length - 1,
      );
    }

    return {
      elements: restoredElements,
      selectedIds: [...topEntry.selectedIds],
      label: topEntry.label,
      timestamp: topEntry.timestamp,
    };
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.lastUndoMaterialized = null;
    this.lastRedoMaterialized = null;
  }
}
