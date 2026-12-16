import type Database from 'better-sqlite3';
import getDb from './db';
import { isVideoUrl } from './media-formats';

export interface ProjectMediaInput {
  id?: number;
  project_id?: number;
  media_type?: string;
  url: string;
  caption?: string;
  sort_order?: number;
  is_active?: number;
}

/**
 * Returns all active project media grouped by project_id.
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
    .prepare(
      'SELECT * FROM project_media WHERE project_id = ? AND is_active = 1 ORDER BY sort_order, id'
    )
    .all(projectId) as ProjectMediaInput[];
}

/**
 * Synchronously replaces the media gallery of a project inside an active
 * database transaction. Callers MUST invoke this within the same transaction
 * that inserts/updates the parent project row so failures roll back atomically.
 *
 * `undefined` leaves the existing gallery untouched; an empty array clears it.
 */
export function syncProjectMediaInTransaction(
  db: Database.Database,
  projectId: number,
  media?: ProjectMediaInput[]
): void {
  if (media === undefined || media === null) return;
  if (!Array.isArray(media)) {
    throw new Error('media must be an array');
  }

  const del = db.prepare('DELETE FROM project_media WHERE project_id = ?');
  const ins = db.prepare(
    `INSERT INTO project_media (project_id, media_type, url, caption, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  del.run(projectId);

  for (let idx = 0; idx < media.length; idx += 1) {
    const item = media[idx];
    if (!item || typeof item !== 'object') {
      throw new Error(`Invalid media item at index ${idx}`);
    }
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    if (!url) {
      throw new Error(`Missing media url at index ${idx}`);
    }
    const mediaType =
      item.media_type === 'video' || (!item.media_type && isVideoUrl(url))
        ? 'video'
        : 'image';
    const caption = typeof item.caption === 'string' ? item.caption : '';
    const sortOrder = typeof item.sort_order === 'number' ? item.sort_order : idx;
    const isActive = item.is_active === undefined ? 1 : item.is_active ? 1 : 0;

    ins.run(projectId, mediaType, url, caption, sortOrder, isActive);
  }
}
