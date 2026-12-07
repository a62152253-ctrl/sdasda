import type { BaseElement } from '../core/types';
import { deepCloneElement } from '../elements/BaseElement';
import { cloneElementsWithNewIds } from '../elements/ElementFactory';

export class ClipboardManager {
  private buffer: BaseElement[] = [];
  private pasteCount = 0;

  copy(elements: BaseElement[], selectedIds: string[]): number {
    const set = new Set(selectedIds);
    const picked = elements.filter((el) => set.has(el.id) && !el.isDeleted);
    this.buffer = picked.map(deepCloneElement);
    this.pasteCount = 0;
    return this.buffer.length;
  }

  hasItems(): boolean {
    return this.buffer.length > 0;
  }

  paste(): BaseElement[] {
    if (this.buffer.length === 0) return [];
    this.pasteCount += 1;
    const offset = 24 * this.pasteCount;
    return cloneElementsWithNewIds(this.buffer, offset, offset).clones;
  }
}
