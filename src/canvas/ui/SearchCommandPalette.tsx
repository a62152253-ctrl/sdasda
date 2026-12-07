import { useEffect, useMemo, useRef, useState } from 'react';
import type { BaseElement, ThemeMode } from '../core/types';
import type { CanvasActionDefinition } from '../editing/ActionRegistry';
import { rankCanvasActions } from '../editing/commandSearch';
import { matchesSearch } from '../../utils/searchText';

interface SearchCommandPaletteProps {
  open: boolean;
  theme: ThemeMode;
  actions: CanvasActionDefinition[];
  elements: BaseElement[];
  onClose: () => void;
  onSelectElement: (id: string) => void;
}

export function SearchCommandPalette({
  open,
  theme,
  actions,
  elements,
  onClose,
  onSelectElement,
}: SearchCommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [scope, setScope] = useState<'all' | 'tools' | 'elements'>('all');
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setScope('all');
      const timer = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const q = query.trim().toLowerCase();
  const matchedActions = useMemo(
    () =>
      scope === 'elements' ? [] : rankCanvasActions(scope === 'tools' ? actions.filter(a => a.id.startsWith('tool_')) : actions, q),
    [actions, q, scope],
  );

  const matchedTextElements = useMemo(
    () =>
      scope === 'tools' ? [] : elements
        .filter((el) => !el.isDeleted && !el.layerHidden && el.text && matchesSearch(q, el.text, el.type))
        .slice(0, 40),
    [elements, q, scope],
  );

  const entries = useMemo(
    () => [
      ...matchedActions.map((act) => ({ kind: 'action' as const, act })),
      ...matchedTextElements.map((el) => ({ kind: 'element' as const, el })),
    ],
    [matchedActions, matchedTextElements],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [q, scope]);

  useEffect(() => {
    if (open) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, q, scope]);

  if (!open) return null;

  const safeIndex = Math.min(activeIndex, Math.max(0, entries.length - 1));
  const runEntry = (idx: number) => {
    const entry = entries[idx];
    if (!entry) return;
    onClose();
    if (entry.kind === 'action') {
      entry.act.perform();
    } else {
      onSelectElement(entry.el.id);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-3 pt-[min(12vh,80px)] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paleta poleceń"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}
        className={`w-full max-w-2xl rounded-2xl border p-3 shadow-2xl ${
          isDark
            ? 'border-slate-700 bg-slate-900 text-slate-100'
            : 'border-slate-200 bg-white text-slate-800'
        }`}
      >
        <div className="mb-3 flex items-center justify-between px-1">
          <span className="text-sm font-bold">Szybkie polecenia</span>
          <button type="button" className="rounded-md px-2 py-1 text-xs opacity-70 hover:opacity-100" onClick={onClose}>Zamknij · Esc</button>
        </div>
        <input
          aria-label="Szukaj poleceń, narzędzi i elementów"
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onClose();
            } else if (e.key === 'ArrowDown' && entries.length > 0) {
              e.preventDefault();
              setActiveIndex((prev) => (prev + 1) % entries.length);
            } else if (e.key === 'ArrowUp' && entries.length > 0) {
              e.preventDefault();
              setActiveIndex((prev) => (prev - 1 + entries.length) % entries.length);
            } else if (e.key === 'Enter' && entries.length > 0) {
              e.preventDefault();
              runEntry(safeIndex);
            }
          }}
          placeholder="Szukaj polecenia lub tekstu na tablicy (↑/↓, Enter)..."
          className="mb-2 w-full rounded-xl border border-slate-300/60 bg-transparent px-3 py-2 text-sm outline-none focus:border-indigo-500"
        />

        <div className="mb-2 flex flex-wrap items-center gap-1 border-b border-slate-500/15 pb-2">
          {(['all', 'tools', 'elements'] as const).map(item => (
            <button type="button" key={item} aria-pressed={scope === item} onClick={() => { setScope(item); inputRef.current?.focus(); }} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${scope === item ? 'bg-indigo-500/15 text-indigo-500' : 'opacity-70 hover:opacity-100'}`}>
              {item === 'all' ? 'Wszystko' : item === 'tools' ? `Narzędzia (${actions.filter(a => a.id.startsWith('tool_')).length})` : 'Tekst na canvasie'}
            </button>
          ))}
          <span className="ml-auto text-[11px] opacity-60">{entries.length} wyników</span>
        </div>
        <div ref={listRef} className="max-h-[min(52vh,440px)] space-y-3 overflow-y-auto pr-1">
          {entries.length === 0 && (
            <p className="py-6 text-center text-xs opacity-60">
              Brak pasujących poleceń lub elementów.
            </p>
          )}

          {matchedActions.length > 0 && (
            <div>
              <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-wider opacity-55">
                Polecenia
              </p>
              {matchedActions.map((act, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={act.id}
                    type="button"
                    data-active={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => runEntry(idx)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      isSelected ? 'bg-indigo-500/20 text-indigo-400' : 'hover:bg-indigo-500/15'
                    }`}
                  >
                    <span>
                      <span className="mr-2 opacity-50">[{act.category}]</span>
                      {act.label}
                    </span>
                    {act.shortcut && (
                      <kbd className="rounded bg-slate-500/15 px-1.5 py-0.5 text-[10px]">
                        {act.shortcut}
                      </kbd>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {matchedTextElements.length > 0 && (
            <div>
              <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-wider opacity-55">
                Elementy tekstowe ({matchedTextElements.length})
              </p>
              {matchedTextElements.map((el, idx) => {
                const entryIdx = matchedActions.length + idx;
                const isSelected = entryIdx === safeIndex;
                return (
                  <button
                    key={el.id}
                    type="button"
                    data-active={isSelected}
                    onMouseEnter={() => setActiveIndex(entryIdx)}
                    onClick={() => runEntry(entryIdx)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      isSelected ? 'bg-indigo-500/20 text-indigo-400' : 'hover:bg-indigo-500/15'
                    }`}
                  >
                    <span className="truncate">{el.text}</span>
                    <span className="ml-2 text-[10px] opacity-55">{el.type}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
