import { normalizeSearchText } from '../../utils/searchText';
import type { CanvasActionDefinition } from './ActionRegistry';

export function rankCanvasActions(actions: readonly CanvasActionDefinition[], query: string, limit = 60): CanvasActionDefinition[] {
  const normalized = normalizeSearchText(query).replace(/⇧/g, 'shift+');
  if (!normalized) return actions.slice(0, limit);
  const tokens = normalized.split(/\s+/);
  return actions.map((action, index) => {
    const label = normalizeSearchText(action.label).replace(/^(narzedzie|blok|szablon):\s*/, '');
    const shortcut = normalizeSearchText(action.shortcut ?? '').replace(/⇧/g, 'shift+');
    const haystack = normalizeSearchText([action.label, action.id.replace(/_/g, ' '), action.category, shortcut, ...(action.keywords ?? [])].join(' '));
    if (!tokens.every(token => haystack.includes(token))) return { action, index, score: -1 };
    const score = (label === normalized ? 100 : 0) + (shortcut === normalized ? 95 : 0) + (label.startsWith(normalized) ? 35 : 0) + (label.includes(normalized) ? 15 : 0) + tokens.filter(token => label.includes(token)).length * 5;
    return { action, index, score };
  }).filter(item => item.score >= 0).sort((a,b) => b.score - a.score || a.index - b.index).slice(0, limit).map(item => item.action);
}
