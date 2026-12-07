import type { ThemeMode } from '../core/types';
import { computeContrastRatio, parseCssColor } from '../ai/staging/OffscreenInspector';
export { buildMinimapProjection } from '../viewport/MinimapProjection';
export type { MinimapViewportProjection } from '../viewport/MinimapProjection';

export function resolveAccessibleTextColor(
  backgroundColor: string,
  preferredColor = '#0f172a',
): { color: string; ratio: number; adjusted: boolean } {
  const bg = parseCssColor(backgroundColor);
  if (!bg || bg.a < 0.2) {
    return { color: preferredColor, ratio: 14, adjusted: false };
  }
  const luma = 0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b;
  const inferredTheme: ThemeMode = luma > 140 ? 'light' : 'dark';
  if (parseCssColor(preferredColor)) {
    const ratio = computeContrastRatio(preferredColor, backgroundColor, inferredTheme);
    if (ratio >= 4.5) {
      return { color: preferredColor, ratio, adjusted: false };
    }
  }
  const rDark = computeContrastRatio('#0f172a', backgroundColor, inferredTheme);
  const rLight = computeContrastRatio('#f8fafc', backgroundColor, inferredTheme);
  return rDark >= rLight
    ? { color: '#0f172a', ratio: rDark, adjusted: true }
    : { color: '#f8fafc', ratio: rLight, adjusted: true };
}

export function getAdaptiveSurfacePalette(theme: ThemeMode) {
  if (theme === 'dark') {
    return {
      canvasBg: '#0f172a',
      gridDot: 'rgba(148, 163, 184, 0.22)',
      surface: '#1e293b',
      surfaceElevated: '#334155',
      textPrimary: '#f8fafc',
      textMuted: '#94a3b8',
      accent: '#818cf8',
      border: '#334155',
    };
  }
  return {
    canvasBg: '#f8fafc',
    gridDot: 'rgba(100, 116, 139, 0.2)',
    surface: '#ffffff',
    surfaceElevated: '#f1f5f9',
    textPrimary: '#0f172a',
    textMuted: '#64748b',
    accent: '#4f46e5',
    border: '#e2e8f0',
  };
}

