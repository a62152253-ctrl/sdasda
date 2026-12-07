import type { ToolId } from '../core/types';

export const MAX_TOOL_PINS = 5;
export const DEFAULT_TOOL_PINS: readonly ToolId[] = ['select', 'hand', 'rectangle', 'arrow', 'pencil'];
export const TOOL_PINS_STORAGE_KEY = 'excalicanvas.toolbar.pins.v1';

export function normalizeToolPins(value: unknown, validIds: readonly ToolId[]): ToolId[] {
  const valid = new Set<string>(validIds);
  if (!Array.isArray(value)) return DEFAULT_TOOL_PINS.filter(id => valid.has(id));
  const pins: ToolId[] = [];
  for (const id of value) {
    if (typeof id === 'string' && valid.has(id) && !pins.includes(id as ToolId)) pins.push(id as ToolId);
    if (pins.length === MAX_TOOL_PINS) break;
  }
  return pins;
}

export function readToolPins(raw: string | null, validIds: readonly ToolId[]): ToolId[] {
  try { return normalizeToolPins(raw === null ? null : JSON.parse(raw), validIds); }
  catch { return normalizeToolPins(null, validIds); }
}

export function toggleToolPin(pins: readonly ToolId[], id: ToolId, validIds: readonly ToolId[]): ToolId[] {
  const current = normalizeToolPins(pins, validIds);
  if (current.includes(id)) return current.filter(pin => pin !== id);
  if (current.length >= MAX_TOOL_PINS || !validIds.includes(id)) return current;
  return [...current, id];
}

export const RECENT_TOOLS_STORAGE_KEY = 'excalicanvas.toolbar.recent.v1';

export function moveToolPin(pins: readonly ToolId[], id: ToolId, offset: -1 | 1, validIds: readonly ToolId[]): ToolId[] {
  const current = normalizeToolPins(pins, validIds);
  const from = current.indexOf(id), to = from + offset;
  if (from < 0 || to < 0 || to >= current.length) return current;
  [current[from], current[to]] = [current[to], current[from]];
  return current;
}

export function readRecentTools(raw: string | null, validIds: readonly ToolId[]): ToolId[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id): id is ToolId => typeof id === 'string' && validIds.includes(id as ToolId)))].slice(0, 6);
  } catch { return []; }
}
