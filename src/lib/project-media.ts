import getDb from './db';

export interface ProjectMediaInput {
  id?: number;
  project_id?: number;
  media_type?: string;
  url: string;
  caption?: string;
  caption_id?: string;
  sort_order?: number;
  is_active?: number;
}

/**
 * Returns all active project media grouped by project_id.
 * Used to embed the gallery into GET /api/projects responses.
 */
export function getProjectMediaMap(): Record<number, ProjectMediaInput[]> {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM project_media WHERE is_active = 1 ORDER BY sort_order, id')
    .all() as (ProjectMediaInput & { project_id: number })[];

  const map: Record<number, ProjectMediaInput[]> = {};
  for (const row of rows) {
    if (!map[row.project_id]) map[row.project_id] = [];
    map[row.project_id].push(row);
  }
  return map;
}

/**
 * Returns active project media for a single project_id.
 */
export function getProjectMediaByProjectId(projectId: number): ProjectMediaInput[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM project_media WHERE project_id = ? AND is_active = 1 ORDER BY sort_order, id')
    .all(projectId) as ProjectMediaInput[];
}

/**
 * Replaces the media gallery of a project with the given list (full CRUD sync).
 * `undefined` leaves the existing gallery untouched; an empty array clears it.
 * Projects may have 0 or more media items.
 */
export async function syncProjectMedia(projectId: number, media?: ProjectMediaInput[]) {
  if (!Array.isArray(media)) return;

  const items = media
    .filter((item) => item && typeof item.url === 'string' && item.url.trim() !== '')
    .map((item, idx) => {
      const caption = item.caption || '';
      const caption_id = item.caption_id || caption;
      return {
        media_type: item.media_type === 'video' ? 'video' : 'image',
        url: item.url.trim(),
        caption,
        caption_id,
        sort_order: typeof item.sort_order === 'number' ? item.sort_order : idx,
        is_active: item.is_active ?? 1,
      };
    });

  const db = getDb();
  const del = db.prepare('DELETE FROM project_media WHERE project_id = ?');
  const ins = db.prepare(
    `INSERT INTO project_media (project_id, media_type, url, caption, caption_id, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  db.transaction(() => {
    del.run(projectId);
    for (const item of items) {
      ins.run(
        projectId,
        item.media_type,
        item.url,
        item.caption,
        item.caption_id,
        item.sort_order,
        item.is_active
      );
    }
  })();
}
