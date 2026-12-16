import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { getProjectMediaByProjectId, syncProjectMedia } from '@/lib/project-media';
import { validateProjectMedia } from '@/lib/project-media-rules';
import type { ProjectCodeSnippet, ProjectMetric, ProjectQuote } from '@/types/admin';

interface ProjectRow {
  id: number;
  metrics: unknown;
  code_snippet: unknown;
  quote: unknown;
  image_url?: string;
  [column: string]: unknown;
}

function parseMetrics(raw: unknown): ProjectMetric[] {
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((m): m is Record<string, unknown> => typeof m === 'object' && m !== null && typeof (m as Record<string, unknown>).value === 'string')
      .map((m) => ({
        value: String(m.value),
        label: typeof m.label === 'string' ? m.label : '',
        ...(typeof m.label_id === 'string' ? { label_id: m.label_id } : {}),
      }));
  } catch {
    return [];
  }
}

function parseCodeSnippet(raw: unknown): ProjectCodeSnippet | null {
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

function parseQuote(raw: unknown): ProjectQuote | null {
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

function serializeMetrics(input: unknown): string {
  if (Array.isArray(input)) {
    const clean = input
      .filter((m): m is Record<string, unknown> => typeof m === 'object' && m !== null)
      .map((m) => ({
        value: typeof m.value === 'string' ? m.value.trim() : '',
        label: typeof m.label === 'string' ? m.label.trim() : '',
        ...(typeof m.label_id === 'string' && m.label_id.trim()
          ? { label_id: m.label_id.trim() }
          : {}),
      }))
      .filter((m) => m.value !== '' || m.label !== '');
    return JSON.stringify(clean);
  }
  if (typeof input === 'string' && input.trim() !== '') {
    try {
      const parsed = JSON.parse(input);
      if (Array.isArray(parsed)) return JSON.stringify(parsed);
    } catch {
      // fall through
    }
  }
  return '[]';
}

function serializeCodeSnippet(input: unknown): string {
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

function serializeQuote(input: unknown): string {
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

function resolveImageUrl(imageUrl: unknown, media: unknown): string {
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

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow | undefined;
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  return NextResponse.json({
    ...project,
    metrics: parseMetrics(project.metrics),
    code_snippet: parseCodeSnippet(project.code_snippet),
    quote: parseQuote(project.quote),
    media: getProjectMediaByProjectId(project.id),
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { id } = await params;

  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { id } = await params;
  const body = await request.json();

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 });
  }

  const mediaError = validateProjectMedia(body.media, false);
  if (mediaError) return NextResponse.json({ error: mediaError }, { status: 400 });

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow | undefined;
  if (!existing) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const titleId = typeof body.title_id === 'string' && body.title_id.trim() ? body.title_id.trim() : title;
  const tagline = body.tagline !== undefined ? String(body.tagline ?? '') : String(existing.tagline ?? '');
  const description = body.description !== undefined ? String(body.description ?? '') : String(existing.description ?? '');
  const descriptionId = body.description_id !== undefined ? String(body.description_id || description) : description;
  const category =
    body.category !== undefined
      ? String(body.category || 'Full-Stack').trim()
      : String(existing.category || 'Full-Stack');
  const architecture =
    body.architecture !== undefined ? String(body.architecture ?? '').trim() : String(existing.architecture ?? '');
  const paragraph1 = body.paragraph1 !== undefined ? String(body.paragraph1 ?? '') : String(existing.paragraph1 ?? '');
  const paragraph1Id = body.paragraph1_id !== undefined ? String(body.paragraph1_id || paragraph1) : paragraph1;
  const paragraph2 = body.paragraph2 !== undefined ? String(body.paragraph2 ?? '') : String(existing.paragraph2 ?? '');
  const paragraph2Id = body.paragraph2_id !== undefined ? String(body.paragraph2_id || paragraph2) : paragraph2;
  const problem = body.problem !== undefined ? String(body.problem ?? '') : String(existing.problem ?? '');
  const problemId = body.problem_id !== undefined ? String(body.problem_id || problem) : problem;
  const solution = body.solution !== undefined ? String(body.solution ?? '') : String(existing.solution ?? '');
  const solutionId = body.solution_id !== undefined ? String(body.solution_id || solution) : solution;
  const impact = body.impact !== undefined ? String(body.impact ?? '') : String(existing.impact ?? '');
  const impactId = body.impact_id !== undefined ? String(body.impact_id || impact) : impact;
  const contributions =
    body.contributions !== undefined ? String(body.contributions ?? '') : String(existing.contributions ?? '');
  const contributionsId =
    body.contributions_id !== undefined ? String(body.contributions_id || contributions) : contributions;
  const role = body.role !== undefined ? String(body.role ?? '') : String(existing.role ?? '');
  const roleId = body.role_id !== undefined ? String(body.role_id || role) : role;
  const year = body.year !== undefined ? String(body.year ?? '') : String(existing.year ?? '');
  const tags =
    body.tags !== undefined
      ? String(body.tags ?? '')
      : body.technologies !== undefined
        ? String(body.technologies ?? '')
        : String(existing.tags ?? '');
  const link =
    body.link !== undefined
      ? String(body.link ?? '')
      : body.project_url !== undefined
        ? String(body.project_url ?? '')
        : String(existing.link ?? '');
  const visualType =
    body.visual_type !== undefined ? String(body.visual_type ?? '').trim() : String(existing.visual_type ?? '');
  const imageUrl =
    body.image_url !== undefined
      ? resolveImageUrl(body.image_url, body.media)
      : resolveImageUrl(existing.image_url, body.media);
  const metricsJson =
    body.metrics !== undefined ? serializeMetrics(body.metrics) : String(existing.metrics ?? '[]');
  const codeSnippetJson =
    body.code_snippet !== undefined
      ? serializeCodeSnippet(body.code_snippet)
      : String(existing.code_snippet ?? '');
  const quoteJson =
    body.quote !== undefined ? serializeQuote(body.quote) : String(existing.quote ?? '');
  const sortOrder = body.sort_order ?? existing.sort_order ?? 0;
  const isActive = body.is_active ?? existing.is_active ?? 1;

  db.prepare(
    `UPDATE projects
     SET title=?, title_id=?, tagline=?, description=?, description_id=?,
         category=?, architecture=?, paragraph1=?, paragraph1_id=?, paragraph2=?, paragraph2_id=?,
         problem=?, problem_id=?, solution=?, solution_id=?,
         impact=?, impact_id=?, contributions=?, contributions_id=?,
         metrics=?, code_snippet=?, quote=?, image_url=?, visual_type=?,
         year=?, role=?, role_id=?, tags=?, link=?, sort_order=?, is_active=?,
         updated_at=CURRENT_TIMESTAMP
     WHERE id=?`
  ).run(
    title,
    titleId,
    tagline,
    description,
    descriptionId,
    category,
    architecture,
    paragraph1,
    paragraph1Id,
    paragraph2,
    paragraph2Id,
    problem,
    problemId,
    solution,
    solutionId,
    impact,
    impactId,
    contributions,
    contributionsId,
    metricsJson,
    codeSnippetJson,
    quoteJson,
    imageUrl,
    visualType,
    year,
    role,
    roleId,
    tags,
    link,
    sortOrder,
    isActive,
    id
  );

  await syncProjectMedia(Number(id), body.media);

  return NextResponse.json({ success: true });
}
