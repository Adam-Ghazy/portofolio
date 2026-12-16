import type { ProjectCodeSnippet, ProjectMetric, ProjectQuote } from '@/types/admin';

export interface ProjectRow {
  id: number;
  metrics: unknown;
  code_snippet: unknown;
  quote: unknown;
  image_url?: string;
  is_active?: number;
  [column: string]: unknown;
}

export function parseMetrics(raw: unknown): ProjectMetric[] {
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is Record<string, unknown> =>
          typeof m === 'object' && m !== null && typeof (m as Record<string, unknown>).value === 'string'
      )
      .map((m) => ({
        value: String(m.value),
        label: typeof m.label === 'string' ? m.label : '',
      }));
  } catch {
    return [];
  }
}

export function parseCodeSnippet(raw: unknown): ProjectCodeSnippet | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const filename = typeof parsed.filename === 'string' ? parsed.filename : '';
    const language = typeof parsed.language === 'string' ? parsed.language : '';
    const code = typeof parsed.code === 'string' ? parsed.code : '';
    if (!filename.trim() && !code.trim()) return null;
    return { filename, language, code };
  } catch {
    return null;
  }
}

export function parseQuote(raw: unknown): ProjectQuote | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const text = typeof parsed.text === 'string' ? parsed.text : '';
    const author = typeof parsed.author === 'string' ? parsed.author : '';
    const role = typeof parsed.role === 'string' ? parsed.role : '';
    if (!text.trim() && !author.trim()) return null;
    return { text, author, role };
  } catch {
    return null;
  }
}

export function serializeMetrics(input: unknown): string {
  if (Array.isArray(input)) {
    const clean = input
      .filter((m): m is Record<string, unknown> => typeof m === 'object' && m !== null)
      .map((m) => ({
        value: typeof m.value === 'string' ? m.value.trim() : '',
        label: typeof m.label === 'string' ? m.label.trim() : '',
      }))
      .filter((m) => m.value !== '' || m.label !== '');
    return JSON.stringify(clean);
  }
  if (typeof input === 'string' && input.trim() !== '') {
    try {
      const parsed = JSON.parse(input);
      if (Array.isArray(parsed)) return serializeMetrics(parsed);
    } catch {
      // fall through
    }
  }
  return '[]';
}

export function serializeCodeSnippet(input: unknown): string {
  if (input === null || input === undefined || input === '') return '';
  if (typeof input === 'string') {
    const parsed = parseCodeSnippet(input);
    return parsed ? JSON.stringify(parsed) : '';
  }
  if (typeof input === 'object' && !Array.isArray(input)) {
    const obj = input as Record<string, unknown>;
    const filename = typeof obj.filename === 'string' ? obj.filename.trim() : '';
    const language = typeof obj.language === 'string' ? obj.language.trim() : '';
    const code = typeof obj.code === 'string' ? obj.code : '';
    if (!filename && !code.trim()) return '';
    return JSON.stringify({ filename, language, code });
  }
  return '';
}

export function serializeQuote(input: unknown): string {
  if (input === null || input === undefined || input === '') return '';
  if (typeof input === 'string') {
    const parsed = parseQuote(input);
    return parsed ? JSON.stringify(parsed) : '';
  }
  if (typeof input === 'object' && !Array.isArray(input)) {
    const obj = input as Record<string, unknown>;
    const text = typeof obj.text === 'string' ? obj.text.trim() : '';
    const author = typeof obj.author === 'string' ? obj.author.trim() : '';
    const role = typeof obj.role === 'string' ? obj.role.trim() : '';
    if (!text && !author) return '';
    return JSON.stringify({ text, author, role });
  }
  return '';
}

export function resolveImageUrl(imageUrl: unknown, media: unknown): string {
  if (typeof imageUrl === 'string' && imageUrl.trim() !== '') {
    return imageUrl.trim();
  }
  if (Array.isArray(media)) {
    const first = media.find(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as { url?: unknown }).url === 'string' &&
        (item as { url: string }).url.trim() !== ''
    ) as { url: string } | undefined;
    if (first) return first.url.trim();
  }
  return '';
}
