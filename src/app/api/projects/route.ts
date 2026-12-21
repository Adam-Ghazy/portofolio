import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { contentCacheHeaders, PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';
import { isDisallowedMediaExtension } from '@/lib/media-formats';
import { getProjectMediaMap, syncProjectMediaInTransaction } from '@/lib/project-media';
import { validateProjectMedia } from '@/lib/project-media-rules';
import {
  parseCodeSnippet,
  parseMetrics,
  parseQuote,
  resolveImageUrl,
  serializeCodeSnippet,
  serializeMetrics,
  serializeQuote,
  type ProjectRow,
} from '@/lib/project-serializers';

function normalizeBoolFlag(value: unknown, fallback: number): number {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return Number(value) ? 1 : 0;
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const isAdmin = Boolean(requireAuth(request));
  const includeInactive = request.nextUrl.searchParams.get('all') === '1' && isAdmin;
  const projects = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM projects ORDER BY sort_order, id'
        : 'SELECT * FROM projects WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all() as ProjectRow[];
  const mediaMap = getProjectMediaMap();

  return NextResponse.json(
    projects.map((p) => ({
      ...p,
      metrics: parseMetrics(p.metrics),
      code_snippet: parseCodeSnippet(p.code_snippet),
      quote: parseQuote(p.quote),
      media: mediaMap[p.id] || [],
    })),
    { headers: contentCacheHeaders(request, includeInactive) }
  );
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const body = await request.json();

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const mediaError = validateProjectMedia(body.media, false);
  if (mediaError) {
    return NextResponse.json({ error: mediaError }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const imageUrl = resolveImageUrl(body.image_url, body.media);
  if (body.detail_image_url !== undefined && body.detail_image_url !== null && typeof body.detail_image_url !== 'string') {
    return NextResponse.json({ error: 'Detail cover image must be a string or null' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }
  const detailImageUrl =
    typeof body.detail_image_url === 'string' ? body.detail_image_url.trim() : '';
  if (detailImageUrl && isDisallowedMediaExtension(detailImageUrl)) {
    return NextResponse.json(
      { error: 'Detail cover image uses an unsupported format (.svg and .mkv are not allowed)' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
  if (imageUrl && isDisallowedMediaExtension(imageUrl)) {
    return NextResponse.json(
      { error: 'Cover image uses an unsupported format (.svg and .mkv are not allowed)' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const tagline = typeof body.tagline === 'string' ? body.tagline.trim() : '';
  const description = typeof body.description === 'string' ? body.description : '';
  const category =
    typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Full-Stack';
  const architecture = typeof body.architecture === 'string' ? body.architecture.trim() : '';
  const paragraph1 = typeof body.paragraph1 === 'string' ? body.paragraph1 : '';
  const problem = typeof body.problem === 'string' ? body.problem : '';
  const solution = typeof body.solution === 'string' ? body.solution : '';
  const impact = typeof body.impact === 'string' ? body.impact : '';
  const role = typeof body.role === 'string' ? body.role : '';
  const year = typeof body.year === 'string' ? body.year : '';
  const tags =
    typeof body.tags === 'string'
      ? body.tags
      : typeof body.technologies === 'string'
        ? body.technologies
        : '';
  const link =
    typeof body.link === 'string'
      ? body.link
      : typeof body.project_url === 'string'
        ? body.project_url
        : '';
  const visualType = typeof body.visual_type === 'string' ? body.visual_type.trim() : '';
  const metricsJson = serializeMetrics(body.metrics);
  const codeSnippetJson = serializeCodeSnippet(body.code_snippet);
  const quoteJson = serializeQuote(body.quote);
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  const createProjectWithMedia = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO projects (
          title, tagline, description,
          category, architecture, paragraph1,
          problem, solution, impact,
          metrics, code_snippet, quote, image_url, detail_image_url, visual_type,
          year, role, tags, link, sort_order, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        tagline,
        description,
        category,
        architecture,
        paragraph1,
        problem,
        solution,
        impact,
        metricsJson,
        codeSnippetJson,
        quoteJson,
        imageUrl,
        detailImageUrl,
        visualType,
        year,
        role,
        tags,
        link,
        sortOrder,
        isActive
      );

    const projectId = Number(result.lastInsertRowid);
    syncProjectMediaInTransaction(db, projectId, body.media);
    return projectId;
  });

  const projectId = createProjectWithMedia();
  return NextResponse.json({ id: projectId }, { headers: PRIVATE_NO_STORE_HEADERS });
}

export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const body = await request.json();
  const id = body.id;

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const mediaError = validateProjectMedia(body.media, false);
  if (mediaError) {
    return NextResponse.json({ error: mediaError }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow | undefined;
  if (!existing) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const imageUrl =
    body.image_url !== undefined
      ? resolveImageUrl(body.image_url, body.media)
      : resolveImageUrl(existing.image_url, body.media);
  if (body.detail_image_url !== undefined && body.detail_image_url !== null && typeof body.detail_image_url !== 'string') {
    return NextResponse.json({ error: 'Detail cover image must be a string or null' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }
  const detailImageUrl =
    body.detail_image_url !== undefined
      ? typeof body.detail_image_url === 'string' ? body.detail_image_url.trim() : ''
      : String(existing.detail_image_url ?? '');
  if (detailImageUrl && isDisallowedMediaExtension(detailImageUrl)) {
    return NextResponse.json(
      { error: 'Detail cover image uses an unsupported format (.svg and .mkv are not allowed)' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
  if (imageUrl && isDisallowedMediaExtension(imageUrl)) {
    return NextResponse.json(
      { error: 'Cover image uses an unsupported format (.svg and .mkv are not allowed)' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const tagline =
    body.tagline !== undefined ? String(body.tagline ?? '').trim() : String(existing.tagline ?? '');
  const description =
    body.description !== undefined ? String(body.description ?? '') : String(existing.description ?? '');
  const category =
    body.category !== undefined
      ? String(body.category || 'Full-Stack').trim()
      : String(existing.category || 'Full-Stack');
  const architecture =
    body.architecture !== undefined
      ? String(body.architecture ?? '').trim()
      : String(existing.architecture ?? '');
  const paragraph1 =
    body.paragraph1 !== undefined ? String(body.paragraph1 ?? '') : String(existing.paragraph1 ?? '');
  const problem = body.problem !== undefined ? String(body.problem ?? '') : String(existing.problem ?? '');
  const solution =
    body.solution !== undefined ? String(body.solution ?? '') : String(existing.solution ?? '');
  const impact = body.impact !== undefined ? String(body.impact ?? '') : String(existing.impact ?? '');
  const role = body.role !== undefined ? String(body.role ?? '') : String(existing.role ?? '');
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
    body.visual_type !== undefined
      ? String(body.visual_type ?? '').trim()
      : String(existing.visual_type ?? '');
  const metricsJson =
    body.metrics !== undefined ? serializeMetrics(body.metrics) : String(existing.metrics ?? '[]');
  const codeSnippetJson =
    body.code_snippet !== undefined
      ? serializeCodeSnippet(body.code_snippet)
      : String(existing.code_snippet ?? '');
  const quoteJson =
    body.quote !== undefined ? serializeQuote(body.quote) : String(existing.quote ?? '');
  const sortOrder = body.sort_order ?? existing.sort_order ?? 0;
  const isActive =
    body.is_active !== undefined
      ? normalizeBoolFlag(body.is_active, 1)
      : Number(existing.is_active ?? 1);

  const updateProjectWithMedia = db.transaction(() => {
    db.prepare(
      `UPDATE projects
       SET title=?, tagline=?, description=?,
           category=?, architecture=?, paragraph1=?,
           problem=?, solution=?, impact=?,
           metrics=?, code_snippet=?, quote=?, image_url=?, detail_image_url=?, visual_type=?,
           year=?, role=?, tags=?, link=?, sort_order=?, is_active=?,
           updated_at=CURRENT_TIMESTAMP
       WHERE id=?`
    ).run(
      title,
      tagline,
      description,
      category,
      architecture,
      paragraph1,
      problem,
      solution,
      impact,
      metricsJson,
      codeSnippetJson,
      quoteJson,
      imageUrl,
      detailImageUrl,
      visualType,
      year,
      role,
      tags,
      link,
      sortOrder,
      isActive,
      id
    );

    syncProjectMediaInTransaction(db, Number(id), body.media);
  });

  updateProjectWithMedia();
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'id required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
