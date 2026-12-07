/**
 * Pure JSON/LLM output parsing helpers with zero dependencies on AI clients or Canvas tools.
 */

export function stripReasoningThinkTags(rawText: string): string {
  const input = rawText.trim();
  if (/^(?:\{|\[|```)/.test(input)) return input;
  const closedStripped = rawText
    .replace(/<(?:think|thought)>[\s\S]*?<\/(?:think|thought)>/gi, '')
    .trim();
  // A truncated reasoning block is not a trusted final response. Preserve only preceding text.
  const open = closedStripped.search(/<(?:think|thought)>/i);
  if (open !== -1) return closedStripped.slice(0, open).trim();
  return closedStripped;
}

export function unwrapStructuredJsonPayload(raw: unknown): Record<string, unknown> | null {
  if (Array.isArray(raw)) {
    return raw.length > 0 ? { action: 'tool_plan', toolActions: raw } : null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  for (const wrapperKey of ['response', 'result', 'output', 'data', 'plan', 'payload', 'canvas']) {
    const inner = obj[wrapperKey];
    if (
      inner &&
      typeof inner === 'object' &&
      !Array.isArray(inner) &&
      !obj.action &&
      !Array.isArray(obj.nodes) &&
      !Array.isArray(obj.toolActions) &&
      !Array.isArray(obj.tool_calls) &&
      !Array.isArray(obj.notes)
    ) {
      return inner as Record<string, unknown>;
    }
  }
  return obj;
}

export function extractJsonBlock(rawText: string): unknown | null {
  const trimmed = stripReasoningThinkTags(rawText);
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const openings = [candidate.indexOf('{'), candidate.indexOf('[')].filter(i => i >= 0).sort((a,b) => a-b);
    for (const start of openings.slice(0, 1)) {
      const end = candidate.lastIndexOf(candidate[start] === '{' ? '}' : ']');
      if (end > start) {
        try { return JSON.parse(candidate.slice(start, end + 1)); } catch { /* try next */ }
      }
    }
    return null;
  }
}

// Repair delimiters outside string values only. Curly quotes inside valid ASCII-quoted strings
// and comma/bracket sequences in code or labels are data, not JSON punctuation.
function repairJsonDelimiters(src: string): string {
  let out = '', quote: '"' | '”' | null = null, escaped = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (escaped) { out += ch; escaped = false; continue; }
      if (ch === '\\') { out += ch; escaped = true; continue; }
      if (ch === quote) { out += '"'; quote = null; }
      else out += quote === '”' && ch === '"' ? '\\"' : ch;
      continue;
    }
    if (ch === '"' || ch === '“') { quote = ch === '“' ? '”' : '"'; out += '"'; continue; }
    if (ch === ',' && /^\s*[}\]]/.test(src.slice(i + 1))) continue;
    out += ch;
  }
  return out;
}

export function repairAndParseJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = stripReasoningThinkTags(raw);
  const blockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  let src = (blockMatch ? blockMatch[1] : trimmed).trim();
  const first = src.indexOf('{');
  const last = src.lastIndexOf('}');
  const arrayStart = src.indexOf('[');
  if (arrayStart !== -1 && (first === -1 || arrayStart < first)) return null;
  if (first > 0) src = src.slice(first);
  // Trim prose only after checking whether the full payload is valid; retain a truncated array tail.
  try { const full = JSON.parse(src); return full && typeof full === 'object' && !Array.isArray(full) ? full : null; } catch { /* repair below */ }
  if (last > first && /[^\s}\],]/.test(src.slice(last + 1))) src = src.slice(0, src.lastIndexOf('}') + 1);
  try {
    const parsed = JSON.parse(src);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    // Repair common LLM JSON formatting glitches (trailing commas, smart quotes)
    const repaired = repairJsonDelimiters(src);
    try {
      const parsed = JSON.parse(repaired);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      // Attempt to close truncated trailing brackets/braces from compact models
      let inStr = false;
      let escaped = false;
      const stack: string[] = [];
      for (let i = 0; i < repaired.length; i += 1) {
        const ch = repaired[i];
        if (escaped) {
          escaped = false;
          continue;
        }
        if (ch === '\\' && inStr) {
          escaped = true;
          continue;
        }
        if (ch === '"') {
          inStr = !inStr;
          continue;
        }
        if (inStr) continue;
        if (ch === '{') stack.push('}');
        else if (ch === '[') stack.push(']');
        else if (ch === '}' || ch === ']') {
          if (stack[stack.length - 1] !== ch) return null;
          stack.pop();
        }
      }
      if (stack.length > 0 && !inStr) {
        const closed = `${repaired.replace(/,\s*$/, '')}${stack.reverse().join('')}`;
        try {
          const parsedClosed = JSON.parse(closed);
          return parsedClosed && typeof parsedClosed === 'object' && !Array.isArray(parsedClosed)
            ? (parsedClosed as Record<string, unknown>)
            : null;
        } catch {
          return null;
        }
      }
      return null;
    }
  }
}
