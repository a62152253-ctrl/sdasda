import { normalizeSearchText } from '../../utils/searchText';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { EditorMode, ThemeMode, ToolId } from '../core/types';
import { DEFAULT_TOOL_PINS, MAX_TOOL_PINS, TOOL_PINS_STORAGE_KEY, readToolPins, toggleToolPin, moveToolPin, readRecentTools, RECENT_TOOLS_STORAGE_KEY } from './toolbarPins';

interface FloatingToolbarProps {
  activeTool: ToolId;
  toolLocked: boolean;
  mode: EditorMode;
  theme: ThemeMode;
  onSelectTool: (tool: ToolId) => void;
  onToggleLock: () => void;
  onChangeMode: (mode: EditorMode) => void;
}

export interface ToolMeta {
  id: ToolId;
  label: string;
  shortcut: string;
  hint?: string;
}

export const ALL_TOOL_GROUPS: Array<{ title: string; items: ToolMeta[] }> = [
  {
    title: 'Nawigacja i zaznaczenie',
    items: [
      { id: 'select', label: 'Zaznacz', shortcut: 'V', hint: 'Zaznaczaj, przesuwaj i skaluj obiekty' },
      { id: 'lasso', label: 'Lasso', shortcut: 'Q', hint: 'Zaznaczanie odręcznym obrysem' },
      { id: 'hand', label: 'Rączka', shortcut: 'H', hint: 'Przesuwaj obszar roboczy' },
      { id: 'zoom', label: 'Lupa', shortcut: 'Z', hint: 'Przybliżaj lub oddalaj (Alt+klik)' },
    ],
  },
  {
    title: 'Kształty i dymki',
    items: [
      { id: 'rectangle', label: 'Prostokąt', shortcut: 'R' },
      { id: 'diamond', label: 'Romb', shortcut: 'D' },
      { id: 'ellipse', label: 'Elipsa', shortcut: 'O' },
      { id: 'triangle', label: 'Trójkąt', shortcut: 'G' },
      { id: 'polygon', label: 'Wielokąt', shortcut: 'Y' },
      { id: 'star', label: 'Gwiazda', shortcut: 'S' },
      { id: 'arc', label: 'Łuk', shortcut: 'U', hint: 'Łuk i wycinek koła' },
      { id: 'callout', label: 'Dymek', shortcut: 'J', hint: 'Dymek z przesuwanym ogonkiem' },
      { id: 'custom', label: 'Kształt', shortcut: 'C', hint: 'Serce, chmura, błyskawica i inne' },
    ],
  },
  {
    title: 'Łączniki i krzywe',
    items: [
      { id: 'arrow', label: 'Strzałka', shortcut: 'A' },
      { id: 'connector', label: 'Łącznik', shortcut: '⇧A', hint: 'Inteligentny łącznik omijający obiekty (Shift+A)' },
      { id: 'line', label: 'Linia', shortcut: 'L' },
      { id: 'bezier', label: 'Bézier', shortcut: 'B', hint: 'Krzywe Béziera (Pióro wektorowe)' },
    ],
  },
  {
    title: 'Rysowanie i pędzle',
    items: [
      { id: 'pencil', label: 'Ołówek', shortcut: '1' },
      { id: 'pen', label: 'Pióro', shortcut: '2' },
      { id: 'brush', label: 'Pędzel', shortcut: '3' },
      { id: 'marker', label: 'Zakreślacz', shortcut: '4' },
      { id: 'calligraphy', label: 'Kaligrafia', shortcut: '5', hint: 'Pióro kaligraficzne ze ściętą stalówką' },
      { id: 'spray', label: 'Aerograf', shortcut: '6', hint: 'Rozpylacz / Spray' },
      { id: 'freedraw', label: 'Pisak', shortcut: 'P', hint: 'Swobodne rysowanie odręczne' },
    ],
  },
  {
    title: 'Treść, adnotacje i maski',
    items: [
      { id: 'text', label: 'Tekst', shortcut: 'T' },
      { id: 'note', label: 'Notatka', shortcut: 'N', hint: 'Karteczka samoprzylepna (Sticky Note)' },
      { id: 'step', label: 'Kroki', shortcut: '8', hint: 'Numerowane stemple kroków (1, 2, 3...)' },
      { id: 'tape', label: 'Spoiler', shortcut: '7', hint: 'Taśma zasłaniająca (odkrywana kliknięciem)' },
      { id: 'redact', label: 'Cenzura', shortcut: '9', hint: 'Mozaika / rozmycie / czarny pasek' },
      { id: 'image', label: 'Obraz', shortcut: 'I', hint: 'Wstaw obraz z dysku' },
      { id: 'crop', label: 'Kadruj', shortcut: '⇧C', hint: 'Kadrowanie obrazu (Shift+C)' },
      { id: 'frame', label: 'Ramka', shortcut: 'F', hint: 'Ramka grupująca (Frame)' },
      { id: 'embeddable', label: 'Embed URL', shortcut: 'M', hint: 'Osadź YouTube lub stronę HTTPS' },
    ],
  },
  {
    title: 'Narzędzia specjalne',
    items: [
      { id: 'eyedropper', label: 'Pipeta', shortcut: '⇧I', hint: 'Próbnik koloru z tablicy (Shift+I)' },
      { id: 'painter', label: 'Malarz', shortcut: '⇧P', hint: 'Malarz formatów / stylów (Shift+P)' },
      { id: 'bucket', label: 'Wiadro', shortcut: '0', hint: 'Szybkie wypełnianie kolorem' },
      { id: 'knife', label: 'Nożyczki', shortcut: 'X', hint: 'Przecinanie kształtów i linii' },
      { id: 'eraser', label: 'Gumka', shortcut: 'E' },
      { id: 'measure', label: 'Miarka', shortcut: 'W', hint: 'Linijka i kątomierz' },
      { id: 'screenshot', label: 'Wycinek', shortcut: '⇧S', hint: 'Zrzut zaznaczonego obszaru do PNG (Shift+S)' },
      { id: 'laser', label: 'Laser', shortcut: 'K', hint: 'Tymczasowy wskaźnik laserowy' },
    ],
  },
];

const TOTAL_TOOL_COUNT = ALL_TOOL_GROUPS.reduce((sum, g) => sum + g.items.length, 0);
const ALL_TOOLS = ALL_TOOL_GROUPS.flatMap(group => group.items);
const VALID_TOOL_IDS = ALL_TOOLS.map(tool => tool.id);
function normalizeToolQuery(value: string): string {
  return normalizeSearchText(value).replace(/⇧/g, 'shift+');
}


export function ToolGlyph({ id }: { id: ToolId }) {
  const props = {
    width: 15,
    height: 15,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (id) {
    case 'select':
      return <svg {...props}><path d="M5 3l14 9-7 2-3 7z" /></svg>;
    case 'lasso':
      return <svg {...props}><ellipse cx="12" cy="10" rx="8" ry="6" strokeDasharray="3 2" /><path d="M12 16c0 3 2 5 5 5" /><circle cx="12" cy="16" r="1.5" fill="currentColor" /></svg>;
    case 'hand':
      return <svg {...props}><path d="M18 11V6a2 2 0 0 0-4 0v4" /><path d="M14 10V4a2 2 0 0 0-4 0v6" /><path d="M10 10V5a2 2 0 0 0-4 0v9" /><path d="M6 14l-1.5-1.5a2 2 0 0 0-2.8 2.8L6.5 20A5 5 0 0 0 10 22h4a6 6 0 0 0 6-6v-5a2 2 0 0 0-4 0" /></svg>;
    case 'zoom':
      return <svg {...props}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /><path d="M11 8v6M8 11h6" /></svg>;
    case 'rectangle':
      return <svg {...props}><rect x="4" y="5" width="16" height="14" rx="2" /></svg>;
    case 'diamond':
      return <svg {...props}><path d="M12 3l9 9-9 9-9-9z" /></svg>;
    case 'ellipse':
      return <svg {...props}><circle cx="12" cy="12" r="8" /></svg>;
    case 'triangle':
      return <svg {...props}><path d="M12 4l9 16H3z" /></svg>;
    case 'polygon':
      return <svg {...props}><path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z" /></svg>;
    case 'star':
      return <svg {...props}><path d="M12 3l2.7 5.6 6.2.9-4.5 4.3 1.1 6.2L12 17.1 6.5 20l1.1-6.2L3.1 9.5l6.2-.9z" /></svg>;
    case 'arc':
      return <svg {...props}><path d="M12 12L4 12A8 8 0 1 1 18.5 16.5Z" /></svg>;
    case 'callout':
      return <svg {...props}><path d="M4 4h16v12H9l-4 4v-4H4z" /></svg>;
    case 'custom':
      return <svg {...props}><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" /></svg>;
    case 'arrow':
      return <svg {...props}><path d="M5 19L19 5" /><path d="M10 5h9v9" /></svg>;
    case 'connector':
      return <svg {...props}><rect x="3" y="4" width="5" height="5" rx="1" /><rect x="16" y="15" width="5" height="5" rx="1" /><path d="M8 6.5h4v11h4" /><path d="m14 15.5 2 2-2 2" /></svg>;
    case 'line':
      return <svg {...props}><path d="M5 19L19 5" /></svg>;
    case 'bezier':
      return <svg {...props}><path d="M4 18C4 9 20 15 20 6" /><circle cx="4" cy="18" r="2" /><circle cx="20" cy="6" r="2" /><line x1="4" y1="18" x2="4" y2="9" strokeDasharray="2 2" /><circle cx="4" cy="9" r="1.5" fill="currentColor" /></svg>;
    case 'pencil':
    case 'freedraw':
      return <svg {...props}><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>;
    case 'pen':
      return <svg {...props}><path d="M12 19l7-7 3 3-7 7-3-3z" /><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" /><path d="M2 2l7.5 7.5" /></svg>;
    case 'brush':
      return <svg {...props}><path d="M9.1 11.9 17.2 3.8a2.8 2.8 0 1 1 4 4l-8.1 8.1" /><path d="M7.1 14.9A3 3 0 0 0 4 18c0 1.3-2.5 1.5-2 2 1.1 1.1 2.5 2 4 2a4 4 0 0 0 4-4 3 3 0 0 0-2.9-3.1Z" /></svg>;
    case 'marker':
      return <svg {...props}><path d="m9 11-6 6v3h9l3-3" /><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" /></svg>;
    case 'calligraphy':
      return <svg {...props}><path d="m14 4 6 6-10 10-7 1 1-7Z" /><path d="m12 6 6 6" /></svg>;
    case 'spray':
      return <svg {...props}><path d="M8 9h6v11H8z" /><path d="M9.5 6h3v3h-3z" /><circle cx="17" cy="5" r="1" fill="currentColor" /><circle cx="20" cy="7" r="1" fill="currentColor" /><circle cx="18" cy="10" r="1" fill="currentColor" /><circle cx="21" cy="4" r="0.8" fill="currentColor" /></svg>;
    case 'text':
      return <svg {...props}><path d="M4 7V4h16v3" /><path d="M12 4v16" /><path d="M9 20h6" /></svg>;
    case 'image':
      return <svg {...props}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m21 16-5-5-6 6-2-2-5 5" /></svg>;
    case 'crop':
      return <svg {...props}><path d="M6 2v14a2 2 0 0 0 2 2h14" /><path d="M18 22V8a2 2 0 0 0-2-2H2" /></svg>;
    case 'note':
      return <svg {...props}><path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z" /><path d="M15 3v6h6" /></svg>;
    case 'step':
      return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="M10 9.5 12 8v8" /></svg>;
    case 'tape':
      return <svg {...props}><rect x="2" y="8" width="20" height="8" rx="1.5" /><path d="M7 8v8M12 8v8M17 8v8" /></svg>;
    case 'redact':
      return <svg {...props}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M7 6v12M11 6v12M15 6v12M3 12h18" /></svg>;
    case 'frame':
      return <svg {...props}><line x1="22" y1="6" x2="2" y2="6" /><line x1="22" y1="18" x2="2" y2="18" /><line x1="6" y1="2" x2="6" y2="22" /><line x1="18" y1="2" x2="18" y2="22" /></svg>;
    case 'embeddable':
      return <svg {...props}><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>;
    case 'eraser':
      return <svg {...props}><path d="m7 21-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21" /><path d="M22 21H7" /></svg>;
    case 'knife':
      return <svg {...props}><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.12 15.88" /><path d="M14.47 14.48 20 20" /><path d="M8.12 8.12 12 12" /></svg>;
    case 'eyedropper':
      return <svg {...props}><path d="m2 22 1-1h3l9-9" /><path d="M3 21v-3l9-9" /><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" /></svg>;
    case 'painter':
      return <svg {...props}><path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z" /><path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7" /></svg>;
    case 'bucket':
      return <svg {...props}><path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z" /><path d="m5 2 5 5" /><path d="M20.5 14.5s2.5 2.7 2.5 4.2a2.5 2.5 0 0 1-5 0c0-1.5 2.5-4.2 2.5-4.2Z" /></svg>;
    case 'measure':
      return <svg {...props}><path d="M21.3 8.7 8.7 21.3c-1 1-2.5 1-3.4 0l-2.6-2.6c-1-1-1-2.5 0-3.4L15.3 2.7c1-1 2.5-1 3.4 0l2.6 2.6c1 1 1 2.5 0 3.4Z" /><path d="m7.5 10.5 2 2" /><path d="m10.5 7.5 2 2" /><path d="m13.5 4.5 2 2" /></svg>;
    case 'screenshot':
      return <svg {...props}><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3M16 20h3a1 1 0 0 0 1-1v-3" /><circle cx="12" cy="12" r="3" /></svg>;
    case 'laser':
      return <svg {...props}><circle cx="12" cy="12" r="2.5" /><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" /></svg>;
    default:
      return <svg {...props}><circle cx="12" cy="12" r="6" /></svg>;
  }
}

export function FloatingToolbar({
  activeTool,
  toolLocked,
  mode,
  theme,
  onSelectTool,
  onToggleLock,
  onChangeMode,
}: FloatingToolbarProps) {
  const [pins, setPins] = useState<ToolId[]>(() => {
    try { return readToolPins(window.localStorage.getItem(TOOL_PINS_STORAGE_KEY), VALID_TOOL_IDS); }
    catch { return [...DEFAULT_TOOL_PINS]; }
  });
  useEffect(() => {
    try { window.localStorage.setItem(TOOL_PINS_STORAGE_KEY, JSON.stringify(pins)); } catch { /* Storage may be disabled. */ }
  }, [pins]);
  const [showAllDrawer, setShowAllDrawer] = useState(false);
  const [drawerQuery, setDrawerQuery] = useState('');
  const [recentTools, setRecentTools] = useState<ToolId[]>(() => {
    try { return readRecentTools(window.localStorage.getItem(RECENT_TOOLS_STORAGE_KEY), VALID_TOOL_IDS); } catch { return []; }
  });
  useEffect(() => {
    try { window.localStorage.setItem(RECENT_TOOLS_STORAGE_KEY, JSON.stringify(recentTools)); } catch { /* Optional preference */ }
  }, [recentTools]);
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const drawerSearchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activeTool !== 'select' && ALL_TOOLS.some(tool => tool.id === activeTool)) {
      setRecentTools(prev => prev[0] === activeTool ? prev : [activeTool, ...prev.filter(id => id !== activeTool)].slice(0, 6));
    }
  }, [activeTool]);

  useEffect(() => {
    if (!showAllDrawer) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowAllDrawer(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAllDrawer(false);
        if (showAllDrawer) drawerTriggerRef.current?.focus();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showAllDrawer]);

  useEffect(() => {
    if (showAllDrawer) {
      setDrawerQuery('');
      const timer = setTimeout(() => drawerSearchRef.current?.focus(), 0);
      return () => clearTimeout(timer);
    }
  }, [showAllDrawer]);

  const filteredGroups = useMemo(() => {
    const q = normalizeToolQuery(drawerQuery);
    if (!q) return ALL_TOOL_GROUPS;
    const terms = q.split(/\s+/);
    return ALL_TOOL_GROUPS.map(grp => ({
      ...grp,
      items: grp.items.filter(item => {
        const haystack = normalizeToolQuery([item.id, item.label, item.shortcut, item.hint, grp.title].join(' '));
        return terms.every(term => haystack.includes(term));
      }),
    })).filter(grp => grp.items.length > 0);
  }, [drawerQuery]);

  const activeMeta = ALL_TOOLS.find(tool => tool.id === activeTool);
  const chooseTool = (id: ToolId) => {
    onSelectTool(id);
    setShowAllDrawer(false);
  };
  const isDark = theme === 'dark';
  useEffect(() => { if (mode !== 'edit') setShowAllDrawer(false); }, [mode]);

  if (mode === 'zen') {
    return (
      <div
        className={`absolute top-3 left-1/2 z-30 -translate-x-1/2 rounded-xl border px-3.5 py-1.5 shadow-md backdrop-blur ${
          isDark
            ? 'border-[#3a3a45] bg-[#232329]/95 text-slate-100'
            : 'border-[#e5e7eb] bg-white/95 text-slate-800'
        }`}
      >
        <button
          type="button"
          onClick={() => onChangeMode('edit')}
          className="text-xs font-semibold text-[#6965db] hover:underline"
        >
          Wyjdź z trybu Zen
        </button>
      </div>
    );
  }

  const surfaceCls = isDark
    ? 'border-white/[0.09] bg-[#18181f]/88 text-[#e4e4ec] shadow-[0_14px_38px_-8px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]'
    : 'border-slate-200/80 bg-white/86 text-[#18181b] shadow-[0_8px_30px_-6px_rgba(15,23,42,0.12),0_0_0_1px_rgba(15,23,42,0.04)]';

  const dividerCls = isDark ? 'bg-white/[0.08]' : 'bg-slate-200/80';

  return (
    <div
      ref={wrapperRef}
      className="studio-toolbar absolute top-[104px] left-1/2 z-40 flex max-w-[96vw] -translate-x-1/2 flex-col items-center gap-2 sm:top-[58px]"
    >
      <div
        role="toolbar"
        aria-label="Narzędzia ExcaliCanvas"
        className={`relative flex flex-wrap items-center justify-center gap-0.5 rounded-2xl border px-1.5 py-1 backdrop-blur-xl ${surfaceCls}`}
      >
        {/* Tool Lock */}
        <button
          type="button"
          onClick={onToggleLock}
          title="Blokada narzędzia (Tool Lock)"
          aria-pressed={toolLocked}
          className={[
            'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
            toolLocked
              ? 'bg-[#6965db] text-white'
              : isDark
                ? 'text-slate-400 hover:bg-[#2e2e36]'
                : 'text-slate-500 hover:bg-[#f1f0ff]',
          ].join(' ')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d={toolLocked ? 'M7 11V7a5 5 0 0 1 10 0v4' : 'M7 11V7a5 5 0 0 1 9.9-1'} />
          </svg>
        </button>

        {mode === 'view' && (
          <>
            <div className={`mx-1 h-5 w-px ${dividerCls}`} />
            {(['hand', 'zoom'] as ToolId[]).map((navId) => {
              const item = ALL_TOOLS.find((t) => t.id === navId);
              if (!item) return null;
              return (
                <button
                  key={navId}
                  type="button"
                  title={`${item.label} (${item.shortcut})`}
                  aria-label={item.label}
                  aria-pressed={activeTool === navId}
                  onClick={() => chooseTool(navId)}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 ${
                    activeTool === navId ? 'bg-[#6965db] text-white shadow-sm' : 'hover:bg-slate-500/10'
                  }`}
                >
                  <ToolGlyph id={navId} />
                </button>
              );
            })}
          </>
        )}

        {mode === 'edit' && (
          <>
            <div className={`mx-1 h-5 w-px ${dividerCls}`} />
            {pins.map(id => {
              const item = ALL_TOOLS.find(tool => tool.id === id);
              if (!item) return null;
              return <button key={id} type="button" title={`${item.label} (${item.shortcut})`}
                aria-label={item.label} aria-pressed={activeTool === id}
                onClick={() => chooseTool(id)}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 ${activeTool === id ? 'bg-[#6965db] text-white shadow-sm' : 'hover:bg-slate-500/10'}`}>
                <ToolGlyph id={id} />
              </button>;
            })}
            <button type="button" ref={drawerTriggerRef} onClick={() => setShowAllDrawer(v => !v)}
              aria-label={`Biblioteka wszystkich ${TOTAL_TOOL_COUNT} narzędzi`} aria-expanded={showAllDrawer}
              title={`Wszystkie narzędzia (${TOTAL_TOOL_COUNT})`}
              className={`ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${showAllDrawer || !pins.includes(activeTool) ? 'border-[#6965db] bg-[#6965db]/15 text-[#6965db]' : 'border-slate-500/20 hover:bg-[#6965db]/10'}`}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d={showAllDrawer ? 'M6 6l12 12M18 6 6 18' : 'M12 5v14M5 12h14'} /></svg>
            </button>
          </>
        )}

        <div className={`mx-1 h-5 w-px ${dividerCls}`} />

        {/* Compact mode pills */}
        <div className={`flex items-center rounded-lg p-0.5 ${isDark ? 'bg-[#18181d]' : 'bg-[#f4f4f7]'}`}>
          {(['edit', 'view', 'zen'] as EditorMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeMode(m)}
              className={[
                'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                mode === m
                  ? isDark
                    ? 'bg-[#403e6a] text-[#e0dfff]'
                    : 'bg-white text-[#4338ca] shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900',
              ].join(' ')}
            >
              {m === 'edit' ? 'Edycja' : m === 'view' ? 'Podgląd' : 'Zen'}
            </button>
          ))}
        </div>
      </div>

      {mode === 'edit' && activeMeta && !showAllDrawer && (
        <div className={`studio-tool-active flex max-w-[90vw] items-center gap-2 rounded-full border px-3 py-1 text-[11px] ${surfaceCls}`}>
          <span className="font-semibold">{activeMeta.label}</span>
          <kbd className="rounded bg-slate-500/15 px-1.5">{activeMeta.shortcut}</kbd>
          {activeMeta.hint && <span className="hidden truncate opacity-70 sm:inline">{activeMeta.hint}</span>}
        </div>
      )}
      {/* Expandable Full Tool Palette Drawer */}
      {mode === 'edit' && showAllDrawer && (
        <div
          role="region" aria-label="Paleta wszystkich narzędzi"
          className={`studio-tool-palette animate-studio-pop w-[760px] max-w-[95vw] rounded-2xl border p-4 shadow-2xl backdrop-blur-xl ${surfaceCls}`}
        >
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-400/20 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-tight">Wszystkie narzędzia</span>
              <span className="rounded-full bg-[#6965db]/15 px-2 py-0.5 text-[10px] font-semibold text-[#6965db]">
                {TOTAL_TOOL_COUNT}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={drawerSearchRef}
                type="search"
                aria-label="Szukaj narzędzi"
                value={drawerQuery}
                onKeyDown={e => {
                  if (e.key === 'Enter' && drawerQuery.trim() && filteredGroups[0]?.items[0]) {
                    e.preventDefault(); chooseTool(filteredGroups[0].items[0].id); drawerTriggerRef.current?.focus();
                  }
                }}
                onChange={(e) => setDrawerQuery(e.target.value)}
                placeholder="Szukaj narzędzia, np. olowek…"
                className={`w-56 rounded-lg border px-2.5 py-1 text-xs outline-none focus:border-[#6965db] ${
                  isDark
                    ? 'border-[#363640] bg-[#18181d] text-slate-100 placeholder:text-slate-500'
                    : 'border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400'
                }`}
              />
              <button
                type="button"
                onClick={() => { setShowAllDrawer(false); drawerTriggerRef.current?.focus(); }}
                aria-label="Zamknij panel narzędzi"
                className="rounded-lg px-2 py-1 text-xs opacity-60 hover:bg-slate-500/10 hover:opacity-100"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-500/20 px-3 py-2 text-xs">
            <span>Przypięte: <strong>{pins.length}/{MAX_TOOL_PINS}</strong> · {pins.length >= MAX_TOOL_PINS ? 'Odepnij narzędzie, aby dodać inne.' : 'Przypnij narzędzia z listy.'}</span>
            <button type="button" onClick={() => setPins([...DEFAULT_TOOL_PINS])} className="rounded-lg px-2 py-1 font-medium text-[#6965db] hover:bg-[#6965db]/10">Przywróć domyślne</button>
          </div>
          {!drawerQuery.trim() && pins.length > 0 && (
            <div className="mb-3 rounded-xl border border-slate-500/15 p-2.5">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider opacity-60">Kolejność paska</p>
              <div className="flex flex-wrap gap-1.5">
                {pins.map((id, idx) => <div key={id} className="flex items-center gap-1 rounded-lg bg-slate-500/10 px-1.5 py-1 text-xs">
                  <button type="button" title="Przesuń w lewo" aria-label={`Przesuń ${ALL_TOOLS.find(t => t.id === id)?.label} w lewo`} disabled={idx === 0} onClick={() => setPins(prev => moveToolPin(prev, id, -1, VALID_TOOL_IDS))} className="px-1 disabled:opacity-20">‹</button>
                  <ToolGlyph id={id}/><span>{ALL_TOOLS.find(t => t.id === id)?.label}</span>
                  <button type="button" title="Przesuń w prawo" aria-label={`Przesuń ${ALL_TOOLS.find(t => t.id === id)?.label} w prawo`} disabled={idx === pins.length - 1} onClick={() => setPins(prev => moveToolPin(prev, id, 1, VALID_TOOL_IDS))} className="px-1 disabled:opacity-20">›</button>
                </div>)}
              </div>
            </div>
          )}
          {!drawerQuery.trim() && recentTools.length > 0 && (
            <div className="mb-3 space-y-1.5">
              <p className="px-1 text-[10px] font-bold uppercase tracking-wider opacity-60">Ostatnio używane</p>
              <div className="flex flex-wrap gap-1.5">
                {recentTools.map(id => {
                  const item = ALL_TOOLS.find(tool => tool.id === id);
                  return item && <button key={id} type="button" onClick={() => chooseTool(id)}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-500/20 px-2.5 py-2 text-xs hover:bg-slate-500/10"><ToolGlyph id={id}/>{item.label}</button>;
                })}
              </div>
            </div>
          )}
          {drawerQuery.trim() && <p className="mb-2 text-xs opacity-70" role="status">{filteredGroups.reduce((n, group) => n + group.items.length, 0)} wyników · Enter wybiera pierwszy</p>}
          {filteredGroups.length === 0 ? (
            <p className="py-6 text-center text-xs opacity-60">
              Brak narzędzi pasujących do „{drawerQuery}”.
            </p>
          ) : (
            <div className="grid max-h-[50dvh] grid-cols-1 gap-x-5 gap-y-4 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredGroups.map((grp) => (
                <div key={grp.title} className="space-y-1.5">
                  <p className="px-1 text-[10px] font-bold uppercase tracking-wider opacity-55">
                    {grp.title}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
                    {grp.items.map((item) => {
                      const active = activeTool === item.id;
                      return (
                        <div key={item.id} className="flex min-w-0 items-stretch gap-0.5">
                        <button
                          type="button"
                          title={item.hint ? `${item.label} — ${item.hint}` : `${item.label} (${item.shortcut})`}
                          onClick={() => {
                            chooseTool(item.id);
                          }}
                          className={`group flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-all ${
                            active
                              ? isDark
                                ? 'bg-[#403e6a] text-[#e0dfff] ring-1 ring-[#6965db] shadow-sm'
                                : 'bg-[#e0dfff] text-[#4338ca] ring-1 ring-[#a5a1f5] shadow-sm'
                              : isDark
                                ? 'bg-[#2a2a32]/50 hover:bg-[#32323c]'
                                : 'bg-slate-50/70 hover:bg-[#f1f0ff]/80'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2 font-medium">
                            <span className="shrink-0 opacity-85 group-hover:opacity-100">
                              <ToolGlyph id={item.id} />
                            </span>
                            <span className="truncate">{item.label}</span>
                          </span>
                          <kbd
                            className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                              active
                                ? 'bg-[#6965db]/20 font-semibold'
                                : isDark
                                  ? 'bg-slate-800 text-slate-400'
                                  : 'bg-white text-slate-500 ring-1 ring-slate-200/80'
                            }`}
                          >
                            {item.shortcut}
                          </kbd>
                        </button>
                        <button type="button" aria-pressed={pins.includes(item.id)}
                          aria-label={`${pins.includes(item.id) ? 'Odepnij' : 'Przypnij'}: ${item.label}`}
                          title={pins.includes(item.id) ? 'Odepnij z paska' : 'Przypnij do paska'}
                          disabled={!pins.includes(item.id) && pins.length >= MAX_TOOL_PINS}
                          onClick={() => setPins(prev => toggleToolPin(prev, item.id, VALID_TOOL_IDS))}
                          className={`flex w-8 shrink-0 items-center justify-center rounded-lg disabled:opacity-25 disabled:cursor-not-allowed ${pins.includes(item.id) ? 'text-[#6965db] bg-[#6965db]/10' : 'opacity-65 hover:bg-slate-500/10'}`}>
                          <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill={pins.includes(item.id) ? 'currentColor' : 'none'}><path d="M16 3 21 8 18 10 16 15 13 16 8 11 9 8 14 6 16 3Z"/><path d="m10.5 13.5-7 7"/></svg>
                        </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
