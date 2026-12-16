import getDb from './db';
import { getProjectMediaMap } from './project-media';
import {
  createEmptyPortfolioData,
  mapDbNote,
  mapDbProject,
  mapRawPortfolioData,
  type LivePortfolioData,
} from './portfolio-mapper';
import type { JournalArticle, ProjectItem } from '@/components/portfolio/data';

export function getPublicPortfolioData(): LivePortfolioData {
  try {
    const db = getDb();

    const sections = db
      .prepare('SELECT * FROM sections WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const rawProjects = db
      .prepare('SELECT * FROM projects WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];
    const mediaMap = getProjectMediaMap();
    const projects = rawProjects.map((p) => ({
      ...p,
      media: mediaMap[Number(p.id)] || [],
    }));

    const services = db
      .prepare('SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const processSteps = db
      .prepare('SELECT * FROM process_steps WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const notes = db
      .prepare('SELECT * FROM notes WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const faqs = db
      .prepare('SELECT * FROM faqs WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const experiences = db
      .prepare('SELECT * FROM experiences WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const education = db
      .prepare('SELECT * FROM education WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const skills = db
      .prepare('SELECT * FROM skills WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const stats = db
      .prepare('SELECT * FROM about_stats WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const settingRows = db.prepare('SELECT key, value FROM settings').all() as {
      key: string;
      value: string;
    }[];
    const settings: Record<string, string> = {};
    for (const row of settingRows) {
      settings[row.key] = row.value ?? '';
    }

    return mapRawPortfolioData({
      sections,
      projects,
      services,
      processSteps,
      notes,
      faqs,
      experiences,
      education,
      skills,
      stats,
      settings,
    });
  } catch (err) {
    console.error('Failed to load public portfolio data from SQLite:', err);
    return createEmptyPortfolioData(
      'error',
      'Portfolio content could not be loaded right now. Please try again later.'
    );
  }
}

export function getPublishedProjectById(idOrSlug: string): {
  project: ProjectItem | null;
  error: string | null;
} {
  try {
    const decoded = decodeURIComponent(idOrSlug).trim();
    const db = getDb();
    const rawProjects = db
      .prepare('SELECT * FROM projects WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];
    const mediaMap = getProjectMediaMap();

    const mapped = rawProjects.map((p, idx) =>
      mapDbProject({ ...p, media: mediaMap[Number(p.id)] || [] }, idx)
    );

    const found = mapped.find((p) => p.id === decoded || p.repoName === decoded) ?? null;
    return { project: found, error: null };
  } catch (err) {
    console.error('Failed to read published project:', err);
    return { project: null, error: 'Failed to load project details.' };
  }
}

export function getPublishedNoteBySlug(slugOrId: string): {
  note: JournalArticle | null;
  error: string | null;
} {
  try {
    const decoded = decodeURIComponent(slugOrId).trim();
    const db = getDb();
    const rawNotes = db
      .prepare('SELECT * FROM notes WHERE is_active = 1 ORDER BY sort_order, id')
      .all() as Record<string, unknown>[];

    const mapped = rawNotes
      .map((n, idx) => mapDbNote(n, idx))
      .filter((n): n is JournalArticle => n !== null);

    const found = mapped.find((n) => n.slug === decoded || n.id === decoded) ?? null;
    return { note: found, error: null };
  } catch (err) {
    console.error('Failed to read published note:', err);
    return { note: null, error: 'Failed to load engineering note.' };
  }
}
