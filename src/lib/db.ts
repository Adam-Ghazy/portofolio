import type Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';

const dbPath = path.join(process.cwd(), 'data', 'portfolio.db');
let db: Database.Database;

function normalizeParams(args: unknown[]): unknown[] {
  return args.map((v) => (v === undefined ? null : v));
}

function toPlainRow<T>(row: T): T {
  if (!row || typeof row !== 'object') return row;
  return { ...(row as Record<string, unknown>) } as T;
}

function openDatabase(filePath: string): Database.Database {
  try {
    // Load better-sqlite3 dynamically at runtime so Turbopack on Windows does not
    // try to create hashed NTFS junction points in .next/node_modules (os error 80).
    const dynamicRequire = eval('require') as NodeRequire;
    const pkgName = ['better', 'sqlite3'].join('-');
    const BetterSqlite3 = dynamicRequire(pkgName) as typeof Database;
    return new BetterSqlite3(filePath);
  } catch {
    // Fallback to Node.js built-in node:sqlite when better-sqlite3 ABI mismatches (e.g. Node 26+)
    const getBuiltin = (process as unknown as {
      getBuiltinModule?: (id: string) => unknown;
    }).getBuiltinModule;
    const sqliteMod = (getBuiltin?.('node:sqlite') ??
      (eval('require') as NodeRequire)('node:sqlite')) as {
      DatabaseSync: new (p: string) => {
        exec: (sql: string) => void;
        prepare: (sql: string) => {
          get: (...args: unknown[]) => unknown;
          all: (...args: unknown[]) => unknown[];
          run: (...args: unknown[]) => { changes: number | bigint; lastInsertRowid: number | bigint };
        };
      };
    };
    const raw = new sqliteMod.DatabaseSync(filePath);
    const adapter = {
      pragma(sql: string) {
        raw.exec(`PRAGMA ${sql}`);
      },
      exec(sql: string) {
        raw.exec(sql);
        return adapter;
      },
      prepare(sql: string) {
        const stmt = raw.prepare(sql);
        return {
          get(...args: unknown[]) {
            return toPlainRow(stmt.get(...normalizeParams(args)));
          },
          all(...args: unknown[]) {
            return stmt.all(...normalizeParams(args)).map((r) => toPlainRow(r));
          },
          run(...args: unknown[]) {
            const res = stmt.run(...normalizeParams(args));
            return {
              changes: Number(res.changes ?? 0),
              lastInsertRowid: Number(res.lastInsertRowid ?? 0),
            };
          },
        };
      },
      transaction<F extends (...args: unknown[]) => unknown>(fn: F): F {
        return ((...args: Parameters<F>) => {
          raw.exec('BEGIN');
          try {
            const result = fn(...args);
            raw.exec('COMMIT');
            return result;
          } catch (err) {
            raw.exec('ROLLBACK');
            throw err;
          }
        }) as F;
      },
    };
    return adapter as unknown as Database.Database;
  }
}

function getDb(): Database.Database {
  if (!db) {
    db = openDatabase(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initTables();
  }
  return db;
}

function tableExists(database: Database.Database, table: string): boolean {
  const row = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(table) as { name?: string } | undefined;
  return Boolean(row?.name);
}

function addColumnIfMissing(
  database: Database.Database,
  table: string,
  col: string,
  definition: string = 'TEXT'
) {
  try {
    const pragma = database.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    const cols = pragma.map((c) => c.name);
    if (!cols.includes(col)) {
      database.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${definition}`);
    }
  } catch (err) {
    console.error(`Failed adding column ${table}.${col}:`, err);
  }
}

function dropColumnIfExists(
  database: Database.Database,
  table: string,
  col: string
): boolean {
  try {
    const pragma = database.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    const cols = pragma.map((c) => c.name);
    if (cols.includes(col)) {
      database.exec(`ALTER TABLE ${table} DROP COLUMN ${col}`);
      return true;
    }
  } catch (err) {
    console.error(`Failed dropping column ${table}.${col}:`, err);
  }
  return false;
}

function inferProjectCategory(tags: string, role: string): string {
  const joined = `${tags} ${role}`.toLowerCase();
  if (
    joined.includes('flutter') ||
    joined.includes('mobile') ||
    joined.includes('android') ||
    joined.includes('ios')
  ) {
    return 'Mobile';
  }
  if (joined.includes('laravel') || joined.includes('backend') || joined.includes('api')) {
    if (joined.includes('next') || joined.includes('react') || joined.includes('full')) {
      return 'Full-Stack';
    }
    return 'Backend / API';
  }
  if (
    joined.includes('react') ||
    joined.includes('next') ||
    joined.includes('frontend') ||
    joined.includes('ui')
  ) {
    return 'Frontend';
  }
  return 'Full-Stack';
}

function inferProjectArchitecture(tags: string): string {
  const lower = tags.toLowerCase();
  if (lower.includes('flutter') && lower.includes('websocket')) return 'Flutter + WebSocket Sync';
  if (lower.includes('flutter') && lower.includes('provider')) return 'Flutter Provider + REST API';
  if (lower.includes('flutter') && lower.includes('sqlite')) return 'Clean Arch + Sync Queue';
  if (lower.includes('flutter')) return 'Flutter + REST API';
  if (lower.includes('next') && lower.includes('laravel')) return 'Next.js App Router + Laravel REST';
  if (lower.includes('laravel') && lower.includes('redis')) return 'Queue Workers + Redis';
  if (lower.includes('laravel')) return 'Laravel + REST API';
  if (lower.includes('next')) return 'Next.js App Router + TypeScript';
  const parts = tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 2);
  return parts.length > 0 ? parts.join(' + ') : 'Modular Full-Stack Architecture';
}

const ACTIVE_SECTION_SLUGS = [
  'hero',
  'about',
  'projects',
  'services',
  'process',
  'notes',
  'experience',
  'skills',
  'contact',
  'footer',
] as const;

const LEGACY_SETTINGS_KEYS = [
  'site_title',
  'site_description',
  'site_description_id',
  'hero_meta',
  'hero_meta_id',
  'footer_tagline',
  'footer_tagline_id',
  'status_left',
  'status_left_id',
  'status_right',
  'status_right_id',
  'phone',
] as const;

const LEGACY_SKILL_TITLES = [
  'PHP',
  'JavaScript',
  'HTML',
  'CSS',
  'API Integration',
  'WebSocket',
  'Firebase',
  'Agile',
  'Scrum',
  'Debugging',
  'AI Coding Agents',
  'Problem Solving',
  'Team Collaboration',
  'Stakeholder Communication',
  'Adaptability',
  'Time Management',
] as const;

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT,
      subtitle TEXT,
      content TEXT,
      image_url TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      tagline TEXT DEFAULT '',
      description TEXT,
      category TEXT DEFAULT 'Full-Stack',
      architecture TEXT DEFAULT '',
      paragraph1 TEXT,
      problem TEXT,
      solution TEXT,
      impact TEXT,
      metrics TEXT,
      code_snippet TEXT DEFAULT '',
      quote TEXT DEFAULT '',
      image_url TEXT,
      visual_type TEXT DEFAULT '',
      year TEXT,
      role TEXT,
      tags TEXT,
      link TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS project_media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      media_type TEXT NOT NULL DEFAULT 'image',
      url TEXT NOT NULL,
      caption TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      timeline TEXT DEFAULT '',
      visual_theme TEXT DEFAULT 'mobile',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS process_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      num TEXT NOT NULL,
      phase TEXT NOT NULL,
      trigger_label TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      align TEXT DEFAULT 'left',
      visual_theme TEXT DEFAULT 'architecture',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'Frontend',
      date TEXT DEFAULT '',
      read_time TEXT DEFAULT '5 min read',
      excerpt TEXT DEFAULT '',
      content TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      visual_theme TEXT DEFAULT 'offline',
      is_featured INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS experiences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL,
      position TEXT NOT NULL,
      period TEXT,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS education (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      degree TEXT NOT NULL,
      institution TEXT NOT NULL,
      period TEXT,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      badge TEXT DEFAULT '',
      show_in_hero INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS about_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      value TEXT NOT NULL,
      label TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT,
      message TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe idempotent column additions for upgrading older databases
  addColumnIfMissing(db, 'sections', 'image_url', 'TEXT');

  addColumnIfMissing(db, 'projects', 'paragraph1', 'TEXT');
  addColumnIfMissing(db, 'projects', 'metrics', 'TEXT');
  addColumnIfMissing(db, 'projects', 'category', "TEXT DEFAULT 'Full-Stack'");
  addColumnIfMissing(db, 'projects', 'tagline', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'projects', 'architecture', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'projects', 'code_snippet', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'projects', 'quote', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'projects', 'visual_type', "TEXT DEFAULT ''");

  addColumnIfMissing(db, 'services', 'timeline', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'services', 'visual_theme', "TEXT DEFAULT 'mobile'");
  addColumnIfMissing(db, 'services', 'updated_at', 'DATETIME');

  addColumnIfMissing(db, 'skills', 'badge', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'skills', 'show_in_hero', 'INTEGER DEFAULT 1');

  addColumnIfMissing(db, 'messages', 'is_read', 'INTEGER DEFAULT 0');

  // Drop unused legacy tables, columns, and rows cleanly
  cleanupLegacySchema();

  const expCount = db.prepare('SELECT COUNT(*) as c FROM experiences').get() as { c: number };
  const eduCount = db.prepare('SELECT COUNT(*) as c FROM education').get() as { c: number };
  const secCount = db.prepare("SELECT COUNT(*) as c FROM sections WHERE slug = 'experience'").get() as { c: number };

  if (expCount.c === 0 || eduCount.c === 0 || secCount.c === 0) {
    seedDefaults();
  }

  runPortfolioMigrations();
}

function cleanupLegacySchema() {
  let schemaChanged = false;

  // 1. Drop unused legacy tables
  if (tableExists(db, 'articles')) {
    db.exec('DROP TABLE IF EXISTS articles');
    schemaChanged = true;
  }
  if (tableExists(db, 'certifications')) {
    db.exec('DROP TABLE IF EXISTS certifications');
    schemaChanged = true;
  }

  // 2. Drop unused legacy columns across active tables
  const columnsToDrop: Record<string, string[]> = {
    sections: ['title_id', 'subtitle_id', 'content_id'],
    projects: [
      'title_id',
      'description_id',
      'problem_id',
      'solution_id',
      'impact_id',
      'role_id',
      'contributions',
      'contributions_id',
      'paragraph1_id',
      'paragraph2',
      'paragraph2_id',
    ],
    project_media: ['caption_id'],
    services: ['icon', 'tags'],
    experiences: [
      'program',
      'program_id',
      'location',
      'position_id',
      'description_id',
      'systems',
      'systems_id',
      'technologies',
      'collaboration',
      'collaboration_id',
    ],
    education: ['location', 'gpa', 'degree_id', 'description_id'],
    skills: ['icon', 'description_id'],
    about_stats: ['label_id'],
  };

  for (const [table, cols] of Object.entries(columnsToDrop)) {
    for (const col of cols) {
      if (dropColumnIfExists(db, table, col)) {
        schemaChanged = true;
      }
    }
  }

  // 3. Remove legacy unused settings keys
  const settingsPlaceholders = LEGACY_SETTINGS_KEYS.map(() => '?').join(', ');
  const deletedSettings = db
    .prepare(`DELETE FROM settings WHERE key IN (${settingsPlaceholders})`)
    .run(...LEGACY_SETTINGS_KEYS);
  if (deletedSettings.changes > 0) {
    schemaChanged = true;
  }

  // 4. Remove any legacy section slugs outside the 10 active portfolio slugs
  const sectionPlaceholders = ACTIVE_SECTION_SLUGS.map(() => '?').join(', ');
  const deletedSections = db
    .prepare(`DELETE FROM sections WHERE slug NOT IN (${sectionPlaceholders})`)
    .run(...ACTIVE_SECTION_SLUGS);
  if (deletedSections.changes > 0) {
    schemaChanged = true;
  }

  // 5. Idempotently remove the 16 legacy Unti filler skills (only if legacy sentinel rows exist)
  const legacySkillSentinel = db
    .prepare(
      "SELECT COUNT(*) as c FROM skills WHERE title IN ('Stakeholder Communication', 'Time Management')"
    )
    .get() as { c: number };

  if (legacySkillSentinel.c > 0) {
    const skillPlaceholders = LEGACY_SKILL_TITLES.map(() => '?').join(', ');
    db.prepare(`DELETE FROM skills WHERE title IN (${skillPlaceholders})`).run(
      ...LEGACY_SKILL_TITLES
    );

    const remainingSkills = db
      .prepare('SELECT id FROM skills ORDER BY sort_order, id')
      .all() as { id: number }[];
    const reindexSkill = db.prepare(
      'UPDATE skills SET sort_order = ?, show_in_hero = ? WHERE id = ?'
    );
    remainingSkills.forEach((skill, idx) => {
      const order = idx + 1;
      reindexSkill.run(order, order <= 7 ? 1 : 0, skill.id);
    });
    schemaChanged = true;
  }

  // 6. Strip legacy label_id keys from projects.metrics JSON if present
  const projectMetricsRows = db
    .prepare('SELECT id, metrics FROM projects WHERE metrics LIKE ?')
    .all('%label_id%') as { id: number; metrics: string }[];

  for (const row of projectMetricsRows) {
    try {
      const parsed = JSON.parse(row.metrics);
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .filter((m): m is Record<string, unknown> => typeof m === 'object' && m !== null)
          .map((m) => ({
            value: typeof m.value === 'string' ? m.value : '',
            label: typeof m.label === 'string' ? m.label : '',
          }));
        db.prepare('UPDATE projects SET metrics = ? WHERE id = ?').run(
          JSON.stringify(cleaned),
          row.id
        );
        schemaChanged = true;
      }
    } catch {
      // Leave malformed JSON untouched
    }
  }

  if (schemaChanged) {
    try {
      db.exec('VACUUM');
    } catch (err) {
      console.error('VACUUM after schema cleanup failed:', err);
    }
  }
}

function runPortfolioMigrations() {
  // 1. Repair FoodLAB project copy if corrupted by earlier placeholder text
  db.prepare(`
    UPDATE projects
    SET problem = ?,
        solution = ?,
        impact = ?,
        category = ?,
        architecture = ?,
        tagline = ?
    WHERE title LIKE '%FoodLAB%'
      AND problem LIKE '%food quality tracking%'
  `).run(
    'The PENS campus canteen faced heavy lunch-hour congestion, with more than 200 students queuing manually across food stalls every day.',
    'Built and launched FoodLAB, a Flutter campus food ordering app connecting students directly with 10+ canteen vendors and live order status updates.',
    'Secured IDR 20M university funding, 300+ active users, 60% reduction in average waiting time, 10+ onboarded vendors, and 4.5+ rating on Google Play Store.',
    'Mobile',
    'Flutter Provider + REST API',
    'Production campus food ordering app connecting students with 10+ canteen vendors and live order tracking.'
  );

  // Backfill empty category or architecture on existing projects
  const projects = db
    .prepare('SELECT id, tags, role, category, architecture FROM projects')
    .all() as { id: number; tags?: string; role?: string; category?: string; architecture?: string }[];

  const updateProjectMeta = db.prepare(
    'UPDATE projects SET category = ?, architecture = ? WHERE id = ?'
  );

  for (const project of projects) {
    const hasCategory = Boolean(project.category && project.category.trim());
    const hasArchitecture = Boolean(project.architecture && project.architecture.trim());
    const inferredCategory = inferProjectCategory(project.tags || '', project.role || '');
    const needsCategoryFix =
      !hasCategory ||
      (!hasArchitecture && project.category === 'Full-Stack' && inferredCategory !== 'Full-Stack') ||
      (project.category === 'Full-Stack' &&
        inferredCategory === 'Mobile' &&
        (project.role || '').toLowerCase().includes('mobile'));

    if (needsCategoryFix || !hasArchitecture) {
      const nextCategory = needsCategoryFix ? inferredCategory : project.category!;
      const nextArchitecture = hasArchitecture
        ? project.architecture!
        : inferProjectArchitecture(project.tags || '');
      updateProjectMeta.run(nextCategory, nextArchitecture, project.id);
    }
  }

  // 2. Services: clear old orphan AI/automation rows or seed if empty
  const serviceCount = db.prepare('SELECT COUNT(*) as c FROM services').get() as { c: number };
  const hasOrphanService = db
    .prepare("SELECT COUNT(*) as c FROM services WHERE title = 'Stealth & Anti-Detection'")
    .get() as { c: number };

  if (serviceCount.c === 0 || hasOrphanService.c > 0) {
    if (hasOrphanService.c > 0) {
      db.prepare('DELETE FROM services').run();
    }
    seedServices();
  }

  // 3. Process Steps: seed if empty
  const processCount = db.prepare('SELECT COUNT(*) as c FROM process_steps').get() as { c: number };
  if (processCount.c === 0) {
    seedProcessSteps();
  }

  // 4. Notes: seed if empty
  const notesCount = db.prepare('SELECT COUNT(*) as c FROM notes').get() as { c: number };
  if (notesCount.c === 0) {
    seedNotes();
  }

  // 5. FAQs: seed if empty
  const faqCount = db.prepare('SELECT COUNT(*) as c FROM faqs').get() as { c: number };
  if (faqCount.c === 0) {
    seedFaqs();
  }

  // 6. Skills: backfill badges and crisp toolkit notes for core skills
  const badgeMap: Record<string, string> = {
    Flutter: 'FL',
    'Next.js': 'NX',
    Laravel: 'LV',
    TypeScript: 'TS',
    React: 'RC',
    'React.js': 'RC',
    PostgreSQL: 'PG',
    MySQL: 'MY',
    'Tailwind CSS': 'TW',
    'Node.js': 'ND',
    'REST API': 'AP',
    Dart: 'DT',
    Docker: 'DK',
    Git: 'GT',
  };

  const toolkitNotes: Record<string, string> = {
    Flutter: 'Cross-platform Android and iOS apps with Provider or Riverpod, offline SQLite sync, and 60fps UI.',
    Dart: 'Strongly typed mobile architecture, async streams, isolates, and clean data layers for Flutter.',
    Laravel: 'Maintainable REST APIs, Sanctum and JWT auth, Redis queues, webhooks, and clean service layers.',
    'Next.js': 'App Router, Server Components, TypeScript, Tailwind CSS, and fast SEO-ready web apps.',
    TypeScript: 'End-to-end strict typing across API contracts, UI components, and full-stack tooling.',
    React: 'Composable component systems, accessible primitives, and responsive interactive interfaces.',
    'React.js': 'Composable component systems, accessible primitives, and responsive interactive interfaces.',
    'REST API': 'Predictable JSON contracts, idempotent endpoints, validation, pagination, and clean error states.',
    MySQL: 'Relational schema design, composite indexing, normalized queries, and safe migrations.',
    PostgreSQL: 'Relational modeling, composite indexing, query tuning, and zero-downtime migrations.',
    'Tailwind CSS': 'Design-token driven utility styling, responsive layouts, and consistent UI polish.',
    'Node.js': 'API routes, real-time workers, build scripts, and lightweight backend services.',
    Docker: 'Reproducible development and staging containers that mirror production environments.',
    Git: 'Clean branching workflows, focused pull requests, code reviews, and automated CI checks.',
  };

  const rawCategoryLabels = new Set([
    'Programming & Development',
    'Backend & API',
    'Database',
    'Tools',
    'Tools & Infrastructure',
    'Soft Skills',
  ]);

  const allSkills = db
    .prepare('SELECT id, title, description, badge FROM skills')
    .all() as { id: number; title: string; description?: string; badge?: string }[];

  const updateSkillBadge = db.prepare('UPDATE skills SET badge = ? WHERE id = ?');
  const updateSkillDesc = db.prepare('UPDATE skills SET description = ? WHERE id = ?');

  for (const skill of allSkills) {
    const targetBadge = badgeMap[skill.title];
    if (targetBadge && (!skill.badge || skill.badge.trim() === '')) {
      updateSkillBadge.run(targetBadge, skill.id);
    }

    const targetNote = toolkitNotes[skill.title];
    if (targetNote && skill.description && rawCategoryLabels.has(skill.description.trim())) {
      updateSkillDesc.run(targetNote, skill.id);
    }
  }

  // 7. Sections: ensure all 10 active portfolio slugs exist and populate empty 'about' content
  const insSectionIfMissing = db.prepare(`
    INSERT OR IGNORE INTO sections (slug, title, subtitle, content, image_url, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);

  insSectionIfMissing.run(
    'services',
    'Areas of focus.',
    'End-to-end software development across mobile apps, modern web interfaces, and dependable backend APIs.',
    '',
    '',
    4
  );
  insSectionIfMissing.run(
    'process',
    'How I build software.',
    'A structured workflow from understanding the problem to shipping reliable applications.',
    '',
    '',
    5
  );
  insSectionIfMissing.run(
    'notes',
    'Engineering notes',
    'Short notes on mobile development, frontend craft, and backend lessons from real projects.',
    '',
    '',
    6
  );
  insSectionIfMissing.run(
    'footer',
    "Let's work together.",
    'Open to full-time Mobile, Frontend, or Full-Stack roles, as well as selected freelance projects.',
    '',
    '',
    10
  );

  const aboutBio =
    "I'm Adam Ghazy Al Falah, a Mobile, Frontend, and Backend Developer based in East Java, Indonesia. I focus on turning manual operational workflows into fast, reliable digital products across Android, web, and REST APIs.\n\nAs an Informatics Engineering graduate from Politeknik Elektronika Negeri Surabaya (PENS), I have shipped production applications for PT. Industri Kereta Api (Persero), local government offices, and campus platforms using Flutter, Next.js, TypeScript, and Laravel.";

  db.prepare(`
    UPDATE sections
    SET content = ?
    WHERE slug = 'about' AND (content IS NULL OR TRIM(content) = '')
  `).run(aboutBio);

  const legacyAboutStatement =
    'I am a fresh graduate developer with 1+ year of hands-on experience building and deploying production applications across mobile, frontend, and backend stacks. Having built systems for PT. Industri Kereta Api (Persero), public government offices, and university platforms, I specialize in transforming manual workflows into intuitive digital solutions.';
  const updatedAboutStatement =
    'From first concept to final launch, I build web and mobile apps that feel effortless, run reliably and simplify everyday workflows.';

  db.prepare(`
    UPDATE sections
    SET subtitle = ?
    WHERE slug = 'about' AND TRIM(subtitle) = ?
  `).run(updatedAboutStatement, legacyAboutStatement);

  // 8. Settings: seed missing active portfolio keys (only the 6 active keys)
  const insSettingIfMissing = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  );
  insSettingIfMissing.run('brand_name', 'Adam.');
  insSettingIfMissing.run(
    'hero_roles',
    'Mobile Developer\nFrontend Developer\nBackend Developer\nFull-Stack Developer'
  );
  insSettingIfMissing.run('email', 'ghozyalfalah02@gmail.com');
  insSettingIfMissing.run('location', 'Madiun, Indonesia');
  insSettingIfMissing.run('github', 'https://github.com/ghozyalfalah');
  insSettingIfMissing.run('linkedin', 'https://www.linkedin.com/in/adamghazy');

  // 9. Sanitize forbidden punctuation (middle dot, em dash, en dash) in project rows
  const projectTextCols = [
    'title',
    'tagline',
    'description',
    'paragraph1',
    'problem',
    'solution',
    'impact',
  ] as const;

  const cleanLegacyPunctuation = (val: string): string =>
    val
      .replace(/\s*·\s*/g, ', ')
      .replace(/\s*[—–]\s*/g, ' - ')
      .replace(/\s{2,}/g, ' ')
      .trim();

  const allProjRows = db
    .prepare(`SELECT id, ${projectTextCols.join(', ')} FROM projects`)
    .all() as Record<string, unknown>[];

  for (const row of allProjRows) {
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const col of projectTextCols) {
      const val = row[col];
      if (typeof val === 'string' && /[·—–]/.test(val)) {
        sets.push(`${col} = ?`);
        params.push(cleanLegacyPunctuation(val));
      }
    }
    if (sets.length > 0) {
      params.push(row.id);
      db.prepare(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`).run(...params);
    }
  }
}

function seedServices() {
  const ins = db.prepare(`
    INSERT INTO services (title, description, timeline, visual_theme, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, 1)
  `);

  const defaults = [
    {
      title: 'Mobile Development',
      description:
        'Cross-platform Flutter apps built for smooth 60fps transitions, offline-first sync, and clean state management.',
      timeline: 'Flutter, Dart, Android',
      visual_theme: 'mobile',
      sort_order: 1,
    },
    {
      title: 'Frontend Development',
      description:
        'Type-safe Next.js and React web interfaces with responsive precision, thoughtful interactions, and reusable components.',
      timeline: 'Next.js, React, TypeScript',
      visual_theme: 'frontend',
      sort_order: 2,
    },
    {
      title: 'Backend & REST APIs',
      description:
        'Maintainable Laravel APIs, normalized relational schemas, secure authentication, background queues, and data sync.',
      timeline: 'Laravel, MySQL, REST API',
      visual_theme: 'backend',
      sort_order: 3,
    },
    {
      title: 'System & Performance',
      description:
        'Optimizing queries, trimming bundle sizes, refactoring legacy modules, and shipping reliable production releases.',
      timeline: 'Docker, Git, Production',
      visual_theme: 'performance',
      sort_order: 4,
    },
  ];

  for (const item of defaults) {
    ins.run(
      item.title,
      item.description,
      item.timeline,
      item.visual_theme,
      item.sort_order
    );
  }
}

function seedProcessSteps() {
  const ins = db.prepare(`
    INSERT INTO process_steps (num, phase, trigger_label, title, description, align, visual_theme, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const defaults = [
    {
      num: '01',
      phase: 'DISCOVERY',
      trigger_label: 'spec ready',
      title: 'Map workflows, data models & APIs',
      description:
        'Before writing features, I map user flows, relational schemas, API contracts, and edge cases so the foundation stays clear.',
      align: 'left',
      visual_theme: 'architecture',
      sort_order: 1,
    },
    {
      num: '02',
      phase: 'BUILD',
      trigger_label: 'git push',
      title: 'Write clean, modular full-stack features',
      description:
        'Mobile screens, web interfaces, and REST endpoints are developed together in small, readable commits with strong typing.',
      align: 'right',
      visual_theme: 'build',
      sort_order: 2,
    },
    {
      num: '03',
      phase: 'TESTING',
      trigger_label: 'qa passed',
      title: 'Verify edge cases, speed & real devices',
      description:
        'Checking API reliability, slow-network behavior, responsive layouts, and smooth performance directly on real Android and desktop hardware.',
      align: 'left',
      visual_theme: 'qa',
      sort_order: 3,
    },
    {
      num: '04',
      phase: 'RELEASE',
      trigger_label: 'shipped',
      title: 'Deploy reliably with clear documentation',
      description:
        'Shipping to production or Play Store with clean environment setups, monitoring, and concise documentation for future maintenance.',
      align: 'right',
      visual_theme: 'deploy',
      sort_order: 4,
    },
  ];

  for (const step of defaults) {
    ins.run(
      step.num,
      step.phase,
      step.trigger_label,
      step.title,
      step.description,
      step.align,
      step.visual_theme,
      step.sort_order
    );
  }
}

function seedNotes() {
  const ins = db.prepare(`
    INSERT OR IGNORE INTO notes (
      slug, title, category, date, read_time, excerpt, content, image_url, visual_theme, is_featured, sort_order, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const defaults = [
    {
      slug: 'offline-sync',
      title: 'Designing offline-first sync in Flutter without losing state',
      category: 'Mobile',
      date: 'Feb 14, 2026',
      read_time: '6 min read',
      excerpt:
        'How an append-only SQLite outbox + idempotency keys eliminates duplicate charges when mobile networks flake out.',
      content:
        'Mobile networks rarely fail cleanly. Most real-world bugs happen in the gray zone where a checkout request leaves the phone, succeeds on the server, and times out before the response reaches the client. When a cashier taps retry under pressure, naive REST calls create duplicate records or double charges.\n\nThe cleanest fix in Flutter is an append-only local SQLite outbox. Every mutation is written to disk first with a client-generated UUID and a pending status. The UI immediately reflects the local write, while a lightweight background worker drains pending rows in order whenever connectivity returns.\n\nOn the backend, each endpoint checks the Idempotency-Key header inside a database transaction before applying state changes. If the same UUID arrives twice after a timeout, the server returns the original stored response instead of processing the transaction again.\n\nPairing deterministic local storage with idempotent APIs turns flaky store Wi-Fi from a critical incident into a routine retry. Users keep working smoothly and reconciliation logs stay clean.',
      image_url: '',
      visual_theme: 'offline',
      is_featured: 1,
      sort_order: 1,
    },
    {
      slug: 'nextjs-lcp',
      title: 'Cutting Next.js LCP by 60% with disciplined rendering',
      category: 'Frontend',
      date: 'Jan 29, 2026',
      read_time: '5 min read',
      excerpt:
        'Keeping client bundles lean, streaming server components thoughtfully, and avoiding hidden hydration waterfalls.',
      content:
        'Slow Largest Contentful Paint in Next.js apps usually traces back to two habits: marking entire page trees as client components and fetching above-the-fold data inside useEffect hooks. Both delay the first meaningful paint until JavaScript downloads, parses, and completes extra network round trips.\n\nStart by keeping page shells, navigation chrome, and hero copy rendered on the server. Push interactivity down to small leaf components so the browser can paint headlines and primary visuals before hydration finishes.\n\nNext, audit image priority and font loading. Preload the hero image with explicit dimensions to eliminate layout shift, and self-host variable fonts with font-display swap so text never waits behind a blank screen.\n\nWhen you treat every kilobyte of client JavaScript as a deliberate budget, Core Web Vitals improve dramatically and the interface feels instant even on mid-range Android devices.',
      image_url: '',
      visual_theme: 'lcp',
      is_featured: 0,
      sort_order: 2,
    },
    {
      slug: 'laravel-api',
      title: 'Pragmatic Laravel API design: queues, idempotency & clean errors',
      category: 'Backend',
      date: 'Jan 11, 2026',
      read_time: '7 min read',
      excerpt:
        'Small architectural habits in Laravel that keep APIs predictable for mobile and web clients months after launch.',
      content:
        'A backend API is easy to write on day one and surprisingly easy to tangle by month three. Keeping Laravel controllers thin and moving business workflows into focused action classes prevents validation rules, database writes, and side effects from colliding.\n\nAny work that talks to a third-party service, sends notifications, or dispatches webhooks belongs on a Redis-backed queue with explicit timeouts and bounded retries. Synchronous HTTP workers should stay free for fast request-response traffic.\n\nEqually important is a consistent error envelope. Returning predictable status codes alongside structured validation messages lets Flutter and TypeScript clients handle failures gracefully without fragile string matching.\n\nThese small habits take minutes to adopt at project kickoff and save dozens of debugging hours once real users hit production.',
      image_url: '',
      visual_theme: 'laravel',
      is_featured: 0,
      sort_order: 3,
    },
    {
      slug: 'motion-for-devs',
      title: 'Why frontend engineers should care about spring physics & lerp',
      category: 'Frontend',
      date: 'Dec 19, 2025',
      read_time: '4 min read',
      excerpt:
        'Using requestAnimationFrame, pointer capture, and two intentional cubic-bezier curves to make web apps feel native.',
      content:
        'Good interface motion is rarely about flashy animations. It is about giving users immediate physical feedback when they click, drag, filter, or switch views so spatial context never disappears.\n\nLinear CSS transitions feel mechanical because real objects accelerate and settle with momentum. Combining a small set of intentional cubic-bezier curves for UI state changes with damped linear interpolation inside requestAnimationFrame loops creates tactile smoothness without heavy animation libraries.\n\nPerformance matters just as much as timing. Restrict animations to transform and opacity so the browser stays on the compositor thread at 60fps, and always respect prefers-reduced-motion for users who want static transitions.\n\nWhen motion is restrained and frame-accurate, web applications stop feeling like static documents and start feeling like crafted native tools.',
      image_url: '',
      visual_theme: 'motion',
      is_featured: 0,
      sort_order: 4,
    },
    {
      slug: 'sqlite-wal',
      title: 'Zero-downtime schema migrations for lean engineering teams',
      category: 'DevOps',
      date: 'Nov 28, 2025',
      read_time: '5 min read',
      excerpt:
        'Expand-and-contract patterns that let you evolve production tables safely without locking active users out.',
      content:
        'Destructive schema changes are one of the fastest ways to cause an avoidable outage. Renaming a column or dropping a field while older application instances are still serving traffic immediately breaks live queries.\n\nThe expand-and-contract pattern avoids this cleanly. First, add the new nullable or defaulted column in an idempotent migration and deploy code that reads both old and new fields while writing the new shape.\n\nOnce production traffic has fully switched over and existing rows are backfilled safely in batches, you can remove legacy reads and clean up obsolete columns in a separate low-risk release.\n\nIn SQLite deployments, enabling WAL mode alongside idempotent startup checks keeps concurrent reads fast and ensures every migration can run repeatedly without corrupting live data.',
      image_url: '',
      visual_theme: 'migrations',
      is_featured: 0,
      sort_order: 5,
    },
  ];

  for (const note of defaults) {
    ins.run(
      note.slug,
      note.title,
      note.category,
      note.date,
      note.read_time,
      note.excerpt,
      note.content,
      note.image_url,
      note.visual_theme,
      note.is_featured,
      note.sort_order
    );
  }
}

function seedFaqs() {
  const ins = db.prepare(`
    INSERT INTO faqs (question, answer, sort_order, is_active)
    VALUES (?, ?, ?, 1)
  `);

  const defaults = [
    {
      question: 'What stack do you work with most?',
      answer:
        'My core stack is Flutter & Dart for mobile apps, Next.js / React / TypeScript for web frontends, and Laravel with MySQL or SQLite for REST APIs.',
      sort_order: 1,
    },
    {
      question: 'What kind of roles or collaborations are you open to?',
      answer:
        "I'm open to full-time Mobile, Frontend, Backend, or Full-Stack Developer roles (remote or Indonesia-based), as well as selected collaborative projects.",
      sort_order: 2,
    },
    {
      question: 'What real-world systems have you shipped so far?',
      answer:
        'I have built and deployed production apps including FoodLAB (300+ active campus users on Google Play), a real-time public service queue app for local government, and internal digitalization systems during my internship at PT. Industri Kereta Api (Persero).',
      sort_order: 3,
    },
    {
      question: 'How do you approach collaborating with a team?',
      answer:
        'I value clear communication, structured Git workflows, readable typed code, and concise documentation so teammates across design, product, and engineering can move smoothly.',
      sort_order: 4,
    },
  ];

  for (const faq of defaults) {
    ins.run(faq.question, faq.answer, faq.sort_order);
  }
}

export function seedDefaults(force = false) {
  if (force) {
    db.exec(`
      DELETE FROM sections;
      DELETE FROM projects;
      DELETE FROM services;
      DELETE FROM process_steps;
      DELETE FROM notes;
      DELETE FROM faqs;
      DELETE FROM experiences;
      DELETE FROM education;
      DELETE FROM skills;
      DELETE FROM about_stats;
    `);
  }

  // 1. Sections (ONLY the 10 active portfolio slugs)
  const insSec = db.prepare(`
    INSERT OR REPLACE INTO sections (slug, title, subtitle, content, image_url, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insSec.run(
    'hero',
    'Adam Ghazy Al Falah',
    'I build mobile and web applications with Flutter, Next.js, and Laravel, turning everyday workflows into clean, reliable software.',
    'Mobile, Frontend & Backend Developer',
    '/uploads/profile_hero.jpg',
    1
  );

  const aboutBio =
    "I'm Adam Ghazy Al Falah, a Mobile, Frontend, and Backend Developer based in East Java, Indonesia. I focus on turning manual operational workflows into fast, reliable digital products across Android, web, and REST APIs.\n\nAs an Informatics Engineering graduate from Politeknik Elektronika Negeri Surabaya (PENS), I have shipped production applications for PT. Industri Kereta Api (Persero), local government offices, and campus platforms using Flutter, Next.js, TypeScript, and Laravel.";

  insSec.run(
    'about',
    'About Me',
    'From first concept to final launch, I build web and mobile apps that feel effortless, run reliably and simplify everyday workflows.',
    aboutBio,
    '',
    2
  );

  insSec.run(
    'projects',
    'All Project',
    'Web and mobile applications I have built across campus platforms, public services, and enterprise operations.',
    '',
    '',
    3
  );

  insSec.run(
    'services',
    'Areas of focus.',
    'End-to-end software development across mobile apps, modern web interfaces, and dependable backend APIs.',
    '',
    '',
    4
  );

  insSec.run(
    'process',
    'How I build software.',
    'A structured workflow from understanding the problem to shipping reliable applications.',
    '',
    '',
    5
  );

  insSec.run(
    'notes',
    'Engineering notes',
    'Short notes on mobile development, frontend craft, and backend lessons from real projects.',
    '',
    '',
    6
  );

  insSec.run(
    'experience',
    'Experience & Education',
    'Hands-on software engineering experience and formal informatics education.',
    '',
    '',
    7
  );

  insSec.run(
    'skills',
    'Tech stack & tools',
    'The languages, frameworks, APIs, databases, and development workflows I use to build reliable production applications.',
    '',
    '',
    8
  );

  insSec.run(
    'contact',
    "Let's connect",
    'Open to full-time Mobile, Frontend, or Full-Stack Developer roles, as well as thoughtful project collaborations.',
    'Open to full-time roles & collaborations',
    '',
    9
  );

  insSec.run(
    'footer',
    "Let's work together.",
    'Open to full-time Mobile, Frontend, or Full-Stack roles, as well as selected freelance projects.',
    '',
    '',
    10
  );

  // 2. Work Experience (PT INKA)
  const insExp = db.prepare(`
    INSERT OR REPLACE INTO experiences (id, company, position, period, description, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insExp.run(
    1,
    'PT. Industri Kereta Api (Persero)',
    'Junior Software Developer Intern',
    'November 2025 - May 2026',
    'Collaborated with cross-functional teams involving Engineering, Operations, and Logistics. Participated in requirement gathering, feature development, REST API integrations, data synchronization, and production deployment.',
    1
  );

  // 3. Featured Projects
  const insProj = db.prepare(`
    INSERT OR REPLACE INTO projects (
      id, title, tagline, description, category, architecture,
      paragraph1, problem, solution, impact, metrics,
      year, role, tags, link, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insProj.run(
    1,
    'FoodLAB - Campus Food Ordering Platform',
    'Production campus food ordering app connecting students with 10+ canteen vendors and live order tracking.',
    'A production campus food ordering mobile platform built to eliminate long canteen queues and streamline vendor order management.',
    'Mobile',
    'Flutter Provider + REST API',
    'The PENS campus canteen hit the same problem every lunch hour: more than 200 students queued in the same window while each food stall ran a single manual ordering line. Queues stretched across the canteen and vendors lost orders from students who chose not to wait.',
    'The PENS campus canteen faced heavy lunch-hour congestion, with more than 200 students queuing manually across food stalls every day.',
    'Built and launched FoodLAB, a Flutter campus food ordering app connecting students directly with 10+ canteen vendors and live order status updates.',
    'Secured IDR 20M university funding, 300+ active users, 60% reduction in average waiting time, 10+ onboarded vendors, and 4.5+ rating on Google Play Store.',
    JSON.stringify([
      { value: '300+', label: 'Active Users' },
      { value: '60%', label: 'Waiting Time Cut' },
      { value: '10+', label: 'Vendors Onboarded' },
      { value: 'Rp 20jt', label: 'University Funding' },
      { value: '4.5+', label: 'Play Store Rating' },
    ]),
    '2023 - 2025',
    'Mobile App Developer (Flutter)',
    'Flutter, Dart, Provider, REST API, Push Notifications, Agile Scrum',
    'https://play.google.com',
    1
  );

  insProj.run(
    2,
    'Real-Time Queue Management System',
    'Live multi-counter digital queue app built with Flutter and WebSockets for local government public services.',
    'A real-time digital queue management system deployed for public services in local government administration.',
    'Mobile',
    'Flutter + WebSocket Sync',
    'Citizen administration at the Gebang Putih urban village office ran on physical paper tickets. Staff issued numbers by hand, waiting halls filled up with no signal of how long the wait would be, and average service time sat at 15 minutes per citizen. With several counters open at once, nobody had a shared view of which counter was free.',
    'The existing public-service queue process relied heavily on manual paper-based processes and resulted in long service waiting times.',
    'Developed and deployed a real-time mobile queue management system supporting multiple service counters with live queue tracking.',
    'Reduced manual processes by 40%, decreased average service time from 15 min to 7 min, added multi-counter support, and published on Google Play Store.',
    JSON.stringify([
      { value: '40%', label: 'Manual Process Cut' },
      { value: '15 to 7 min', label: 'Service Time' },
      { value: 'Multi', label: 'Counter Support' },
      { value: 'Play', label: 'Store Published' },
    ]),
    '2024',
    'Mobile App Developer (Flutter)',
    'Flutter, Dart, REST API, WebSocket, Real-Time Sync',
    'https://play.google.com',
    2
  );

  // 4. Skills (8 core technical skills; 1..7 in Hero Core Stack, #8 Docker in About Tech Stack)
  const insSkill = db.prepare(`
    INSERT OR REPLACE INTO skills (id, title, description, badge, show_in_hero, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insSkill.run(1, 'Flutter', 'Cross-platform Android and iOS apps with Provider or Riverpod, offline SQLite sync, and 60fps UI.', 'FL', 1, 1);
  insSkill.run(2, 'Dart', 'Strongly typed mobile architecture, async streams, isolates, and clean data layers for Flutter.', 'DT', 1, 2);
  insSkill.run(3, 'Laravel', 'Maintainable REST APIs, Sanctum and JWT auth, Redis queues, webhooks, and clean service layers.', 'LV', 1, 3);
  insSkill.run(4, 'React.js', 'Composable component systems, accessible primitives, and responsive interactive interfaces.', 'RC', 1, 4);
  insSkill.run(5, 'REST API', 'Predictable JSON contracts, idempotent endpoints, validation, pagination, and clean error states.', 'AP', 1, 5);
  insSkill.run(6, 'MySQL', 'Relational schema design, composite indexing, normalized queries, and safe migrations.', 'MY', 1, 6);
  insSkill.run(7, 'Git', 'Clean branching workflows, focused pull requests, code reviews, and automated CI checks.', 'GT', 1, 7);
  insSkill.run(8, 'Docker', 'Reproducible development and staging containers that mirror production environments.', 'DK', 0, 8);

  // 5. Education
  const insEdu = db.prepare(`
    INSERT OR REPLACE INTO education (id, degree, institution, period, description, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insEdu.run(
    1,
    'Bachelor of Applied Informatics Engineering',
    'Electronic Engineering Polytechnic Institute of Surabaya (PENS)',
    'June 2024 - July 2025',
    'Advanced curriculum covering mobile application architecture, distributed backend services, agile development, and production software deployment.',
    1
  );

  insEdu.run(
    2,
    'Diploma in Informatics Engineering',
    'Electronic Engineering Polytechnic Institute of Surabaya (PENS)',
    'June 2021 - June 2024',
    'Core informatics engineering foundations including data structures, database design, fullstack web development, and mobile application engineering.',
    2
  );

  // 6. General Developer Statistics
  const insStat = db.prepare(`
    INSERT OR REPLACE INTO about_stats (id, value, label, sort_order)
    VALUES (?, ?, ?, ?)
  `);

  insStat.run(1, '1+ yr', 'Hands-on Experience', 1);
  insStat.run(2, '3+', 'Production Systems Built', 2);
  insStat.run(3, '300+', 'Active Users Served', 3);
  insStat.run(4, '2', 'Play Store Apps Published', 4);

  // 7. Portfolio default collections
  seedServices();
  seedProcessSteps();
  seedNotes();
  seedFaqs();

  // 8. Settings (ONLY the 6 active keys)
  const insSet = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  insSet.run('brand_name', 'Adam.');
  insSet.run('hero_roles', 'Mobile Developer\nFrontend Engineer\nBackend Developer\nFull-Stack Builder');
  insSet.run('email', 'ghozyalfalah02@gmail.com');
  insSet.run('location', 'Madiun, Indonesia');
  insSet.run('github', 'https://github.com/ghozyalfalah');
  insSet.run('linkedin', 'https://www.linkedin.com/in/adamghazy');

  // Seed default admin - password: admin123
  const defaultPasswordHash = bcrypt.hashSync('admin123', 12);
  db.prepare('INSERT OR IGNORE INTO admin_users (username, password_hash) VALUES (?, ?)')
    .run('admin', defaultPasswordHash);
}

export default getDb;
