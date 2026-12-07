export function normalizeSearchText(value: string): string {
  return value.toLocaleLowerCase('pl').normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l').trim();
}
export function matchesSearch(query: string, ...fields: string[]): boolean {
  const normalized = normalizeSearchText(query);
  if (!normalized) return true;
  const haystack = normalizeSearchText(fields.join(' '));
  return normalized.split(/\s+/).every(term => haystack.includes(term));
}
