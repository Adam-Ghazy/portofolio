import type Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { getDbPath } from './paths';

export const CURRENT_SCHEMA_VERSION = 3;

const DISALLOWED_BOOTSTRAP_PASSWORDS = new Set([
  'admin123',
  'password',
  '123456',
  '12345678',
  'admin',
  'changeme',
]);

export const MIN_ADMIN_PASSWORD_LENGTH = 12;

let db: Database.Database | null = null;
let currentDbPath: string | null = null;

function normalizeParams(args: unknown[]): unknown[] {
  return args.map((v) => (v === undefined ? null : v));
}

function toPlainRow<T>(row: T): T {
  if (!row || typeof row !== 'object') return row;
  return { ...(row as Record<string, unknown>) } as T;
}

function openDatabase(filePath: string): Database.Database {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  try {
    // Load better-sqlite3 dynamically at runtime so Turbopack on Windows does not
    // try to create hashed NTFS junction points in .next/node_modules (os error 80).
    const dynamicRequire = eval('require') as NodeRequire;
    const pkgName = ['better', 'sqlite3'].join('-');
    const BetterSqlite3 = dynamicRequire(pkgName) as typeof Database;
    return new BetterSqlite3(filePath);
  } catch {
    // Fallback to Node.js built-in node:sqlite when better-sqlite3 ABI mismatches (e.g. Node 26+)
    const getBuiltin = (
      process as unknown as {
        getBuiltinModule?: (id: string) => unknown;
      }
    ).getBuiltinModule;
    const sqliteMod = (getBuiltin?.('node:sqlite') ??
      (eval('require') as NodeRequire)('node:sqlite')) as {
      DatabaseSync: new (p: string) => {
        exec: (sql: string) => void;
        close: () => void;
        prepare: (sql: string) => {
          get: (...args: unknown[]) => unknown;
          all: (...args: unknown[]) => unknown[];
          run: (...args: unknown[]) => {
            changes: number | bigint;
            lastInsertRowid: number | bigint;
          };
        };
      };
    };
    const raw = new sqliteMod.DatabaseSync(filePath);
    let txDepth = 0;

    const adapter = {
      pragma(sql: string, options?: { simple?: boolean }) {
        const trimmed = sql.trim();
        if (trimmed.includes('=')) {
          raw.exec(`PRAGMA ${trimmed}`);
          return undefined;
        }
        const rows = raw.prepare(`PRAGMA ${trimmed}`).all().map((r) => toPlainRow(r));
        if (options?.simple) {
          const first = rows[0] as Record<string, unknown> | undefined;
          return first ? Object.values(first)[0] : undefined;
        }
        return rows;
      },
      exec(sql: string) {
        raw.exec(sql);
        return adapter;
      },
      close() {
        raw.close();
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
          const isOuter = txDepth === 0;
          const sp = `sp_${txDepth}`;
          txDepth += 1;
          raw.exec(isOuter ? 'BEGIN' : `SAVEPOINT ${sp}`);
          try {
            const result = fn(...args);
            raw.exec(isOuter ? 'COMMIT' : `RELEASE SAVEPOINT ${sp}`);
            return result;
          } catch (err) {
            try {
              raw.exec(isOuter ? 'ROLLBACK' : `ROLLBACK TO SAVEPOINT ${sp}`);
              if (!isOuter) raw.exec(`RELEASE SAVEPOINT ${sp}`);
            } catch {
              // ignore rollback errors if transaction was already aborted
            }
            throw err;
          } finally {
            txDepth -= 1;
          }
        }) as F;
      },
    };
    return adapter as unknown as Database.Database;
  }
}

export function closeDb(): void {
  if (db) {
    try {
      db.close();
    } catch {
      // ignore close errors
    }
    db = null;
    currentDbPath = null;
  }
}

function getUserVersion(database: Database.Database): number {
  const row = database.prepare('PRAGMA user_version').get() as
    | { user_version?: number }
    | undefined;
  return Number(row?.user_version ?? 0);
}

function setUserVersion(database: Database.Database, version: number): void {
  database.exec(`PRAGMA user_version = ${Math.trunc(version)}`);
}

function addColumnIfMissing(
  database: Database.Database,
  table: string,
  col: string,
  definition = 'TEXT'
): void {
  const pragma = database.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  const cols = pragma.map((c) => c.name);
  if (!cols.includes(col)) {
    database.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${definition}`);
  }
}

function ensureSchemaTables(database: Database.Database): void {
  database.exec(`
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
      detail_image_url TEXT,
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
      read_time TEXT DEFAULT '',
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
}

function validateProvisionPassword(password: string): string | null {
  if (password.length < MIN_ADMIN_PASSWORD_LENGTH) {
    return `Admin password must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters.`;
  }
  if (DISALLOWED_BOOTSTRAP_PASSWORDS.has(password.toLowerCase())) {
    return 'Admin password uses a disallowed weak/default password.';
  }
  return null;
}

/**
 * Explicit admin provisioning: only inserts an initial admin user when the
 * admin_users table is empty AND both ADMIN_USERNAME and ADMIN_PASSWORD are
 * explicitly supplied in the environment. Never overwrites existing accounts
 * and never falls back to a fixed default password.
 */
function provisionInitialAdminFromEnvIfEmpty(database: Database.Database): void {
  const existingCount = database
    .prepare('SELECT COUNT(*) as c FROM admin_users')
    .get() as { c: number };
  if (existingCount.c > 0) return;

  const username = process.env.ADMIN_USERNAME?.trim() ?? '';
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!username || !password) return;

  const passwordErr = validateProvisionPassword(password);
  if (passwordErr) {
    throw new Error(`Invalid ADMIN_PASSWORD configuration: ${passwordErr}`);
  }

  const hash = bcrypt.hashSync(password, 12);
  database
    .prepare('INSERT OR IGNORE INTO admin_users (username, password_hash) VALUES (?, ?)')
    .run(username, hash);
}

/**
 * Versioned, non-destructive schema migrations for existing databases.
 * Never reseeds intentionally empty tables, never drops legacy tables such as
 * certifications, never deletes custom rows/slugs/settings, and never uses
 * INSERT OR REPLACE on parent tables with foreign keys.
 */
function runVersionedMigrations(database: Database.Database): void {
  let version = getUserVersion(database);

  if (version < 1) {
    const migrateV1 = database.transaction(() => {
      addColumnIfMissing(database, 'sections', 'image_url', 'TEXT');
      addColumnIfMissing(database, 'sections', 'is_active', 'INTEGER DEFAULT 1');
      addColumnIfMissing(database, 'sections', 'updated_at', 'DATETIME');

      addColumnIfMissing(database, 'projects', 'paragraph1', 'TEXT');
      addColumnIfMissing(database, 'projects', 'problem', 'TEXT');
      addColumnIfMissing(database, 'projects', 'solution', 'TEXT');
      addColumnIfMissing(database, 'projects', 'impact', 'TEXT');
      addColumnIfMissing(database, 'projects', 'metrics', 'TEXT');
      addColumnIfMissing(database, 'projects', 'category', "TEXT DEFAULT 'Full-Stack'");
      addColumnIfMissing(database, 'projects', 'tagline', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'projects', 'architecture', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'projects', 'code_snippet', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'projects', 'quote', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'projects', 'visual_type', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'projects', 'updated_at', 'DATETIME');

      addColumnIfMissing(database, 'services', 'timeline', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'services', 'visual_theme', "TEXT DEFAULT 'mobile'");
      addColumnIfMissing(database, 'services', 'updated_at', 'DATETIME');

      addColumnIfMissing(database, 'notes', 'read_time', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'notes', 'excerpt', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'notes', 'content', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'notes', 'image_url', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'notes', 'visual_theme', "TEXT DEFAULT 'offline'");
      addColumnIfMissing(database, 'notes', 'is_featured', 'INTEGER DEFAULT 0');
      addColumnIfMissing(database, 'notes', 'updated_at', 'DATETIME');

      addColumnIfMissing(database, 'experiences', 'updated_at', 'DATETIME');
      addColumnIfMissing(database, 'faqs', 'updated_at', 'DATETIME');
      addColumnIfMissing(database, 'process_steps', 'updated_at', 'DATETIME');

      addColumnIfMissing(database, 'skills', 'badge', "TEXT DEFAULT ''");
      addColumnIfMissing(database, 'skills', 'show_in_hero', 'INTEGER DEFAULT 1');

      addColumnIfMissing(database, 'messages', 'is_read', 'INTEGER DEFAULT 0');

      setUserVersion(database, 1);
    });
    migrateV1();
    version = 1;
  }

  if (version < 2) {
    const migrateV2 = database.transaction(() => {
      // Fix exact legacy typo without overwriting customized titles
      database
        .prepare(
          "UPDATE sections SET title = 'All projects', updated_at = CURRENT_TIMESTAMP WHERE slug = 'projects' AND TRIM(title) = 'All Project'"
        )
        .run();

      // Remove unverified 60% claim only from the untouched default note title
      database
        .prepare(
          "UPDATE notes SET title = 'Improving Next.js LCP with disciplined rendering', updated_at = CURRENT_TIMESTAMP WHERE slug = 'nextjs-lcp' AND TRIM(title) = 'Cutting Next.js LCP by 60% with disciplined rendering'"
        )
        .run();

      setUserVersion(database, 2);
    });
    migrateV2();
    version = 2;
  }

  if (version < 3) {
    const migrateV3 = database.transaction(() => {
      addColumnIfMissing(database, 'projects', 'detail_image_url', 'TEXT');
      setUserVersion(database, 3);
    });
    migrateV3();
  }
}

function seedServices(database: Database.Database): void {
  const ins = database.prepare(`
    INSERT INTO services (title, description, timeline, visual_theme, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, 1)
  `);

  const defaults = [
    {
      title: 'Mobile Development',
      description:
        'Cross-platform Flutter apps built for smooth transitions, offline-first sync, and clean state management.',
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

function seedNotes(database: Database.Database): void {
  const ins = database.prepare(`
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
      read_time: '1 min read',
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
      title: 'Improving Next.js LCP with disciplined rendering',
      category: 'Frontend',
      date: 'Jan 29, 2026',
      read_time: '1 min read',
      excerpt:
        'Keeping client bundles lean, streaming server components thoughtfully, and avoiding hidden hydration waterfalls.',
      content:
        'Slow Largest Contentful Paint in Next.js apps usually traces back to two habits: marking entire page trees as client components and fetching above-the-fold data inside useEffect hooks. Both delay the first meaningful paint until JavaScript downloads, parses, and completes extra network round trips.\n\nStart by keeping page shells, navigation chrome, and hero copy rendered on the server. Push interactivity down to small leaf components so the browser can paint headlines and primary visuals before hydration finishes.\n\nNext, audit image priority and font loading. Preload the hero image with explicit dimensions to eliminate layout shift, and self-host variable fonts with font-display swap so text never waits behind a blank screen.\n\nWhen you treat every kilobyte of client JavaScript as a deliberate budget, Core Web Vitals improve and the interface feels responsive even on mid-range Android devices.',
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
      read_time: '1 min read',
      excerpt:
        'Small architectural habits in Laravel that keep APIs predictable for mobile and web clients months after launch.',
      content:
        'A backend API is easy to write on day one and surprisingly easy to tangle by month three. Keeping Laravel controllers thin and moving business workflows into focused action classes prevents validation rules, database writes, and side effects from colliding.\n\nAny work that talks to a third-party service, sends notifications, or dispatches webhooks belongs on a Redis-backed queue with explicit timeouts and bounded retries. Synchronous HTTP workers should stay free for fast request-response traffic.\n\nEqually important is a consistent error envelope. Returning predictable status codes alongside structured validation messages lets Flutter and TypeScript clients handle failures gracefully without fragile string matching.\n\nThese small habits take minutes to adopt at project kickoff and save dozens of debugging hours once real users hit production.',
      image_url: '',
      visual_theme: 'laravel',
      is_featured: 0,
      sort_order: 3,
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

function seedFaqs(database: Database.Database): void {
  const ins = database.prepare(`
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

/**
 * Bootstraps initial portfolio data ONLY for a brand-new database.
 * Uses INSERT OR IGNORE (never INSERT OR REPLACE) and never creates a hardcoded admin password.
 */
function bootstrapFreshDatabase(database: Database.Database): void {
  const runBootstrap = database.transaction(() => {
    const insSec = database.prepare(`
      INSERT OR IGNORE INTO sections (slug, title, subtitle, content, image_url, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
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
      'From first concept to final launch, I build web and mobile apps that simplify everyday workflows and hold up in production.',
      aboutBio,
      '',
      2
    );

    insSec.run(
      'projects',
      'All projects',
      'Web and mobile applications I have built across campus platforms, public services, and enterprise operations.',
      '',
      '',
      3
    );

    insSec.run(
      'services',
      'Areas of focus',
      'End-to-end software development across mobile apps, modern web interfaces, and dependable backend APIs.',
      '',
      '',
      4
    );

    insSec.run(
      'notes',
      'Engineering notes',
      'Short notes on mobile development, frontend craft, and backend lessons from real projects.',
      '',
      '',
      5
    );

    insSec.run(
      'experience',
      'Experience & Education',
      'Hands-on software engineering experience and formal informatics education.',
      '',
      '',
      6
    );

    insSec.run(
      'skills',
      'Tech stack & tools',
      'The languages, frameworks, APIs, databases, and development workflows I use to build reliable production applications.',
      '',
      '',
      7
    );

    insSec.run(
      'contact',
      "Let's connect",
      'Send a note with details about the role or project you have in mind.',
      'Open to full-time roles & collaborations',
      '',
      8
    );

    insSec.run(
      'footer',
      "Let's work together.",
      'Interested in collaborating or hiring? Reach out via the contact form or email.',
      '',
      '',
      9
    );

    const insExp = database.prepare(`
      INSERT INTO experiences (company, position, period, description, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    insExp.run(
      'PT. Industri Kereta Api (Persero)',
      'Junior Software Developer Intern',
      'November 2025 - May 2026',
      'Collaborated with cross-functional teams involving Engineering, Operations, and Logistics. Participated in requirement gathering, feature development, REST API integrations, data synchronization, and production deployment.',
      1
    );

    const insProj = database.prepare(`
      INSERT INTO projects (
        title, tagline, description, category, architecture,
        paragraph1, problem, solution, impact, metrics,
        year, role, tags, link, sort_order, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    insProj.run(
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
      '',
      0
    );

    insProj.run(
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
      '',
      1
    );

    const insSkill = database.prepare(`
      INSERT INTO skills (title, description, badge, show_in_hero, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    insSkill.run(
      'Flutter',
      'Cross-platform Android and iOS apps with Provider or Riverpod, offline SQLite sync, and responsive UI.',
      'FL',
      1,
      1
    );
    insSkill.run(
      'Dart',
      'Strongly typed mobile architecture, async streams, isolates, and clean data layers for Flutter.',
      'DT',
      1,
      2
    );
    insSkill.run(
      'Laravel',
      'Maintainable REST APIs, Sanctum and JWT auth, Redis queues, webhooks, and clean service layers.',
      'LV',
      1,
      3
    );
    insSkill.run(
      'React.js',
      'Composable component systems, accessible primitives, and responsive interactive interfaces.',
      'RC',
      1,
      4
    );
    insSkill.run(
      'REST API',
      'Predictable JSON contracts, idempotent endpoints, validation, pagination, and clean error states.',
      'AP',
      1,
      5
    );
    insSkill.run(
      'MySQL',
      'Relational schema design, composite indexing, normalized queries, and safe migrations.',
      'MY',
      1,
      6
    );
    insSkill.run(
      'Git',
      'Clean branching workflows, focused pull requests, code reviews, and automated CI checks.',
      'GT',
      1,
      7
    );
    insSkill.run(
      'Docker',
      'Reproducible development and staging containers that mirror production environments.',
      'DK',
      0,
      8
    );

    const insEdu = database.prepare(`
      INSERT INTO education (degree, institution, period, description, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    insEdu.run(
      'Bachelor of Applied Informatics Engineering',
      'Electronic Engineering Polytechnic Institute of Surabaya (PENS)',
      'June 2024 - July 2025',
      'Advanced curriculum covering mobile application architecture, distributed backend services, agile development, and production software deployment.',
      1
    );
    insEdu.run(
      'Diploma in Informatics Engineering',
      'Electronic Engineering Polytechnic Institute of Surabaya (PENS)',
      'June 2021 - June 2024',
      'Core informatics engineering foundations including data structures, database design, fullstack web development, and mobile application engineering.',
      2
    );

    const insStat = database.prepare(`
      INSERT INTO about_stats (value, label, sort_order, is_active)
      VALUES (?, ?, ?, 1)
    `);
    insStat.run('1+ yr', 'Hands-on Experience', 0);
    insStat.run('3+', 'Production Systems Built', 1);
    insStat.run('300+', 'Active Users Served', 2);
    insStat.run('2', 'Play Store Apps Published', 3);

    seedServices(database);
    seedNotes(database);
    seedFaqs(database);

    const insSet = database.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
    insSet.run('brand_name', 'Adam.');
    insSet.run(
      'hero_roles',
      'Mobile Developer\nFrontend Developer\nBackend Developer\nFull-Stack Developer'
    );
    insSet.run('email', 'ghozyalfalah02@gmail.com');
    insSet.run('location', 'Madiun, Indonesia');
    insSet.run('github', 'https://github.com/ghozyalfalah');
    insSet.run('linkedin', 'https://www.linkedin.com/in/adamghazy');

    setUserVersion(database, CURRENT_SCHEMA_VERSION);
  });

  runBootstrap();
}

function initializeDatabase(database: Database.Database): void {
  database.pragma('journal_mode = WAL');
  database.pragma('foreign_keys = ON');

  const existingTables = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[];

  const isFreshDatabase = existingTables.length === 0;

  ensureSchemaTables(database);

  if (isFreshDatabase) {
    bootstrapFreshDatabase(database);
  } else {
    runVersionedMigrations(database);
  }

  provisionInitialAdminFromEnvIfEmpty(database);
}

function getDb(): Database.Database {
  const targetPath = getDbPath();
  if (db && currentDbPath !== targetPath) {
    closeDb();
  }
  if (!db) {
    const opened = openDatabase(targetPath);
    try {
      initializeDatabase(opened);
      db = opened;
      currentDbPath = targetPath;
    } catch (err) {
      try {
        opened.close();
      } catch {
        // ignore close errors
      }
      throw err;
    }
  }
  return db;
}

export default getDb;
