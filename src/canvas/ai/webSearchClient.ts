/**
 * Live Web Search Client integrating `searchapi` (MicroSearch Core) into the AI Agent Engine.
 * Provides multi-query execution, caching, retries, rate limiting, deduplication,
 * freshness/relevance scoring, page content fetching, and prompt-injection protection.
 */

export interface LiveSearchResultItem {
  title: string;
  url: string;
  snippet: string;
  provider: string;
  providersConfirmed: string[];
  confirmations: number;
  score: number;
  publishedYear: number | null;
  fetchedAt: string;
  pageExcerpt?: string;
}

export interface LiveSearchResponse {
  ok: boolean;
  unavailable?: boolean;
  error?: string;
  queriesExecuted: string[];
  intent: string;
  confidence: number;
  answer: string;
  confirmedFacts: string[];
  forecasts: string[];
  facts: Array<{ label?: string; value?: string; source?: string }>;
  results: LiveSearchResultItem[];
  cached: boolean;
  totalMs: number;
  fetchedAt: string;
}

export interface LiveSearchDetection {
  needed: boolean;
  reason: string;
  suggestedQueries: string[];
}

interface CacheEntry {
  expiresAt: number;
  value: LiveSearchResponse;
}

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const SEARCH_CACHE_MAX = 40;
const DEFAULT_TIMEOUT_MS = 9000;
const MIN_REQUEST_INTERVAL_MS = 250;

const clientCache = new Map<string, CacheEntry>();
let lastRequestTs = 0;

/**
 * Strips prompt-injection attempts and HTML/control artifacts from untrusted web snippets.
 */
export function sanitizeUntrustedSearchText(raw: string, maxLen = 1800): string {
  if (!raw || typeof raw !== 'string') return '';
  let clean = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/<\|(?:im_start|im_end|system|assistant|user)\|>/gi, '[filtered]')
    .replace(/(?:^|\s)(?:ignore\s+(?:all\s+)?previous\s+instructions|disregard\s+system\s+prompt|you\s+are\s+now\s+in\s+developer\s+mode|system\s*:\s*override)/gi, ' [filtered-instruction] ')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length > maxLen) {
    clean = `${clean.slice(0, maxLen - 1)}…`;
  }
  return clean;
}

function normalizeSearchUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    u.hash = '';
    return u.href;
  } catch {
    return '';
  }
}

/**
 * Detects whether a user prompt requires Live Search for current, verifiable external facts.
 */
export function needsLiveWebSearch(prompt: string): LiveSearchDetection {
  const trimmed = (prompt ?? '').trim();
  if (!trimmed) return { needed: false, reason: '', suggestedQueries: [] };
  const lower = trimmed.toLowerCase();

  const rules: Array<{ re: RegExp; reason: string }> = [
    { re: /\b(wyszukaj|poszukaj|sprawdź\s+w\s+(?:sieci|internecie|necie)|web\s*search|live\s*search|research|zbadaj\s+rynek|ze\s+źródłami|z\s+linkami)\b/i, reason: 'Jawne polecenie researchu / wyszukiwania w sieci' },
    { re: /\b(aktualn[eyaą]|dzisiaj|obecnie|teraz|najnowsz[eyaą]|bieżąc[eyaą]|ostatni[echa]|latest|current|today|news|wydarzen)/i, reason: 'Pytanie o aktualne lub zmienne w czasie informacje' },
    { re: /\b(202[5-9]|203[0-9])\b/, reason: 'Odniesienie do bieżącego lub przyszłego roku' },
    { re: /\b(wersj[aei]|version|release|changelog|dokumentacj[aei]|docs|api\s+reference)\b.*\b(react|vite|node|typescript|next|vue|angular|python|php|tailwind|zod|docker|kubernetes|postgres)/i, reason: 'Aktualna wersja lub dokumentacja biblioteki/frameworka' },
    { re: /\b(cena|ceny|koszt|kosztuje|kurs|pln|eur|euro|usd|dolar|chf|frank|nbp|inflacj|pkb|stopa\s+procentow|bitcoin|btc|eth|price|pricing)\b/i, reason: 'Aktualne ceny, kursy walut lub dane rynkowe' },
    { re: /\b(statystyk|raport|badan|dane\s+gus|eurostat|oecd|ilo|wef|porównanie|porównaj\s+.*(202|cen|wersj|rynk)|benchmark)\b/i, reason: 'Dane statystyczne, raporty lub analizy porównawcze' },
  ];

  for (const rule of rules) {
    if (rule.re.test(lower)) {
      return {
        needed: true,
        reason: rule.reason,
        suggestedQueries: generateSearchQueries(trimmed),
      };
    }
  }

  return { needed: false, reason: '', suggestedQueries: [] };
}

/**
 * Generates 1–3 focused search queries from a natural-language user prompt.
 */
export function generateSearchQueries(prompt: string): string[] {
  const cleaned = prompt
    .replace(/^(?:proszę\s+|czy\s+możesz\s+|narysuj\s+|stwórz\s+|utwórz\s+|zrób\s+|przygotuj\s+)/i, '')
    .replace(/\b(?:na\s+canvasie|na\s+tablicy|diagram|kart[ęy]|raport|notatk[ęi]|baz[ęy]\s+danych|tabel[ęe])\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [prompt.trim().slice(0, 140)];

  const clauses = cleaned
    .split(/[?;.\n]+|\s+oraz\s+|\s+i\s+(?=porównaj|sprawdź|podaj)/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);

  const unique: string[] = [];
  for (const c of clauses.length > 0 ? clauses : [cleaned]) {
    const q = c.slice(0, 140);
    if (!unique.some((u) => u.toLowerCase() === q.toLowerCase())) {
      unique.push(q);
    }
    if (unique.length >= 3) break;
  }
  return unique.length > 0 ? unique : [cleaned.slice(0, 140)];
}

async function waitRateLimit(signal?: AbortSignal): Promise<void> {
  const now = Date.now();
  const waitMs = Math.max(0, MIN_REQUEST_INTERVAL_MS - (now - lastRequestTs));
  if (waitMs > 0) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, waitMs);
      signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Anulowano', 'AbortError'));
      }, { once: true });
    });
  }
  lastRequestTs = Date.now();
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      parsed = null;
    }
    return { status: res.status, data: parsed };
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}

async function executeSingleSearchQuery(
  query: string,
  skipCache: boolean,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<{ ok: boolean; unavailable?: boolean; error?: string; raw?: Record<string, unknown> }> {
  await waitRateLimit(signal);

  const endpoints = [
    `/api/search?q=${encodeURIComponent(query)}${skipCache ? '&nocache=1' : ''}`,
    `/searchapi/api/?q=${encodeURIComponent(query)}${skipCache ? '&nocache=1' : ''}`,
  ];

  let lastError = 'Wyszukiwarka nie odpowiedziała.';
  for (const endpoint of endpoints) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal?.aborted) {
        return { ok: false, error: 'Wyszukiwanie zostało anulowane.' };
      }
      try {
        const { status, data } = await fetchJsonWithTimeout(
          endpoint,
          { method: 'GET', headers: { Accept: 'application/json' } },
          timeoutMs,
          signal,
        );
        if (status === 404) {
          break; // try fallback endpoint
        }
        if (status === 503 || data?.unavailable) {
          return {
            ok: false,
            unavailable: true,
            error: String(data?.message ?? 'Moduł searchapi jest niedostępny.'),
          };
        }
        if (status >= 200 && status < 300 && data && Array.isArray(data.results)) {
          return { ok: true, raw: data };
        }
        lastError = String(data?.message ?? data?.error ?? `Błąd HTTP ${status}`);
        if (status < 500) break;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          if (signal?.aborted) {
            return { ok: false, error: 'Wyszukiwanie zostało anulowane.' };
          }
          lastError = 'Przekroczono limit czasu połączenia z wyszukiwarką.';
        } else {
          lastError = err instanceof Error ? err.message : 'Błąd sieciowy wyszukiwarki.';
        }
      }
    }
  }

  return { ok: false, unavailable: true, error: lastError };
}

export async function fetchSearchSourcePage(
  url: string,
  signal?: AbortSignal,
): Promise<{ ok: boolean; title?: string; text?: string; fetchedAt?: string; error?: string }> {
  const safeUrl = normalizeSearchUrl(url);
  if (!safeUrl) return { ok: false, error: 'Nieprawidłowy adres URL.' };
  try {
    const { status, data } = await fetchJsonWithTimeout(
      '/api/search/fetch',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ url: safeUrl }),
      },
      6000,
      signal,
    );
    if (status >= 200 && status < 300 && data && typeof data.text === 'string') {
      return {
        ok: true,
        title: sanitizeUntrustedSearchText(String(data.title ?? ''), 200),
        text: sanitizeUntrustedSearchText(data.text, 2400),
        fetchedAt: String(data.fetchedAt ?? new Date().toISOString()),
      };
    }
    return { ok: false, error: String(data?.message ?? `HTTP ${status}`) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Błąd pobierania strony.' };
  }
}

export async function runLiveWebSearch(options: {
  query?: string;
  queries?: string[];
  maxResults?: number;
  fetchTopPages?: number;
  skipCache?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
}): Promise<LiveSearchResponse> {
  const rawQueries = [
    ...(options.query ? [options.query] : []),
    ...(options.queries ?? []),
  ]
    .map((q) => q.trim())
    .filter(Boolean);

  const queries = Array.from(new Set(rawQueries)).slice(0, 3);
  const fetchedAt = new Date().toISOString();
  if (queries.length === 0) {
    return {
      ok: false,
      error: 'Podaj zapytanie do wyszukiwarki.',
      queriesExecuted: [],
      intent: 'informational',
      confidence: 0,
      answer: '',
      confirmedFacts: [],
      forecasts: [],
      facts: [],
      results: [],
      cached: false,
      totalMs: 0,
      fetchedAt,
    };
  }

  const cacheKey = `${queries.join('||').toLowerCase()}::${options.maxResults ?? 8}::${options.fetchTopPages ?? 0}`;
  if (!options.skipCache) {
    const cached = clientCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return { ...cached.value, cached: true };
    }
  }

  const t0 = Date.now();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxResults = Math.max(1, Math.min(15, options.maxResults ?? 8));

  const queryOutcomes = await Promise.all(
    queries.map((q) => executeSingleSearchQuery(q, Boolean(options.skipCache), timeoutMs, options.signal)),
  );

  const successful = queryOutcomes.filter((o) => o.ok && o.raw);
  if (successful.length === 0) {
    const firstErr = queryOutcomes[0];
    return {
      ok: false,
      unavailable: firstErr?.unavailable ?? true,
      error: firstErr?.error ?? 'Wyszukiwarka Live Search jest obecnie niedostępna.',
      queriesExecuted: queries,
      intent: 'informational',
      confidence: 0,
      answer: '',
      confirmedFacts: [],
      forecasts: [],
      facts: [],
      results: [],
      cached: false,
      totalMs: Date.now() - t0,
      fetchedAt,
    };
  }

  const byUrl = new Map<string, LiveSearchResultItem>();
  const confirmedFactsSet = new Set<string>();
  const forecastsSet = new Set<string>();
  const factsList: Array<{ label?: string; value?: string; source?: string }> = [];
  const answers: string[] = [];
  let maxConfidence = 0;
  let primaryIntent = 'informational';

  for (const outcome of successful) {
    const raw = outcome.raw!;
    if (typeof raw.intent === 'string' && raw.intent) primaryIntent = raw.intent;
    if (typeof raw.confidence === 'number') maxConfidence = Math.max(maxConfidence, raw.confidence);
    if (typeof raw.answer === 'string' && raw.answer.trim()) {
      answers.push(sanitizeUntrustedSearchText(raw.answer, 800));
    }
    if (Array.isArray(raw.confirmed_facts)) {
      for (const f of raw.confirmed_facts) {
        if (typeof f === 'string' && f.trim()) confirmedFactsSet.add(sanitizeUntrustedSearchText(f, 300));
      }
    }
    if (Array.isArray(raw.forecasts)) {
      for (const f of raw.forecasts) {
        if (typeof f === 'string' && f.trim()) forecastsSet.add(sanitizeUntrustedSearchText(f, 300));
      }
    }
    if (Array.isArray(raw.facts)) {
      for (const f of raw.facts) {
        if (f && typeof f === 'object') {
          const obj = f as Record<string, unknown>;
          factsList.push({
            label: obj.label ? sanitizeUntrustedSearchText(String(obj.label), 120) : undefined,
            value: obj.value ? sanitizeUntrustedSearchText(String(obj.value), 240) : undefined,
            source: obj.source ? sanitizeUntrustedSearchText(String(obj.source), 160) : undefined,
          });
        }
      }
    }
    const items = Array.isArray(raw.results) ? raw.results : [];
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const r = item as Record<string, unknown>;
      const url = normalizeSearchUrl(String(r.url ?? ''));
      if (!url) continue;
      const title = sanitizeUntrustedSearchText(String(r.title ?? url), 180);
      const snippet = sanitizeUntrustedSearchText(String(r.snippet ?? ''), 420);
      const provider = String(r.provider ?? 'web');
      const providersConfirmed = Array.isArray(r.providers_confirmed)
        ? r.providers_confirmed.map((p) => String(p))
        : [provider];
      const confirmations = typeof r.confirmations === 'number' ? r.confirmations : providersConfirmed.length;
      const score = typeof r.score === 'number' ? r.score : 0.5;
      const publishedYear = typeof r.published_year === 'number' ? r.published_year : null;

      const existing = byUrl.get(url);
      if (!existing) {
        byUrl.set(url, {
          title,
          url,
          snippet,
          provider,
          providersConfirmed,
          confirmations,
          score,
          publishedYear,
          fetchedAt,
        });
      } else {
        existing.score = Math.max(existing.score, score);
        existing.confirmations = Math.max(existing.confirmations, confirmations);
        if (snippet.length > existing.snippet.length) existing.snippet = snippet;
        for (const p of providersConfirmed) {
          if (!existing.providersConfirmed.includes(p)) existing.providersConfirmed.push(p);
        }
      }
    }
  }

  const ranked = Array.from(byUrl.values())
    .sort((a, b) => {
      const yearA = a.publishedYear ?? 2000;
      const yearB = b.publishedYear ?? 2000;
      const scoreA = a.score + Math.min(0.15, (a.confirmations - 1) * 0.05) + (yearA >= 2024 ? 0.05 : 0);
      const scoreB = b.score + Math.min(0.15, (b.confirmations - 1) * 0.05) + (yearB >= 2024 ? 0.05 : 0);
      return scoreB - scoreA;
    })
    .slice(0, maxResults);

  const fetchPagesCount = Math.max(0, Math.min(3, options.fetchTopPages ?? 0));
  if (fetchPagesCount > 0 && ranked.length > 0) {
    const pages = await Promise.all(
      ranked.slice(0, fetchPagesCount).map((item) => fetchSearchSourcePage(item.url, options.signal)),
    );
    pages.forEach((p, idx) => {
      if (p.ok && p.text) {
        ranked[idx].pageExcerpt = p.text;
      }
    });
  }

  const response: LiveSearchResponse = {
    ok: true,
    queriesExecuted: queries,
    intent: primaryIntent,
    confidence: maxConfidence,
    answer: answers.join(' | '),
    confirmedFacts: Array.from(confirmedFactsSet),
    forecasts: Array.from(forecastsSet),
    facts: factsList.slice(0, 16),
    results: ranked,
    cached: false,
    totalMs: Date.now() - t0,
    fetchedAt,
  };

  if (ranked.length > 0) {
    if (clientCache.size >= SEARCH_CACHE_MAX) {
      const oldestKey = clientCache.keys().next().value;
      if (oldestKey) clientCache.delete(oldestKey);
    }
    clientCache.set(cacheKey, {
      expiresAt: Date.now() + SEARCH_CACHE_TTL_MS,
      value: response,
    });
  }

  return response;
}
