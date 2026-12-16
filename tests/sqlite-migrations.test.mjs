import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import {
  REPO_ROOT,
  TEST_ADMIN_PASS,
  TEST_ADMIN_USER,
  loginAdmin,
  makeTempDir,
  provisionAdmin,
  removeDirSafe,
  startNextServer,
} from './helpers.mjs';

test('Fresh DB bootstrap creates schema v2 with no hardcoded default password and supports explicit provisioning', async () => {
  const tmpDir = makeTempDir('pf-fresh-');
  const dbPath = path.join(tmpDir, 'nested', 'fresh.db');
  const uploadDir = path.join(tmpDir, 'uploads');

  let server;
  try {
    server = await startNextServer({ dbPath, uploadDir });

    const res = await fetch(`${server.baseUrl}/api/projects`);
    assert.equal(res.status, 200);
    const projects = await res.json();
    assert.ok(Array.isArray(projects) && projects.length >= 2);
    assert.ok(projects.some((p) => p.title.includes('FoodLAB')));

    await server.stop();
    server = null;

    const db = new DatabaseSync(dbPath);
    try {
      const userVersion = db.prepare('PRAGMA user_version').get().user_version;
      assert.equal(userVersion, 2);

      const integrity = db.prepare('PRAGMA integrity_check').get();
      assert.equal(Object.values(integrity)[0], 'ok');

      const fkViolations = db.prepare('PRAGMA foreign_key_check').all();
      assert.deepEqual(fkViolations, []);

      // No fixed admin123 bootstrap account created
      const adminCount = db.prepare('SELECT COUNT(*) as c FROM admin_users').get().c;
      assert.equal(adminCount, 0);

      // Fresh seed has no unverified 60% LCP claim and no generic play.google.com link
      const lcpNote = db.prepare("SELECT title FROM notes WHERE slug = 'nextjs-lcp'").get();
      assert.ok(lcpNote && !String(lcpNote.title).includes('60%'));

      const foodlab = db.prepare("SELECT link FROM projects WHERE title LIKE '%FoodLAB%'").get();
      assert.equal(foodlab.link, '');
    } finally {
      db.close();
    }

    // Weak password rejected by provisioning script
    assert.throws(() => {
      execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts', 'provision-admin.mjs')], {
        cwd: REPO_ROOT,
        env: { ...process.env, DB_PATH: dbPath, ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'admin123' },
        stdio: 'pipe',
      });
    });

    // Explicit strong provisioning succeeds and does not overwrite existing account on rerun
    provisionAdmin(dbPath, TEST_ADMIN_USER, TEST_ADMIN_PASS);
    const db2 = new DatabaseSync(dbPath);
    const hashBefore = db2
      .prepare('SELECT password_hash FROM admin_users WHERE username = ?')
      .get(TEST_ADMIN_USER).password_hash;
    db2.close();

    provisionAdmin(dbPath, TEST_ADMIN_USER, 'DifferentStrongPass!9999');
    const db3 = new DatabaseSync(dbPath);
    const hashAfter = db3
      .prepare('SELECT password_hash FROM admin_users WHERE username = ?')
      .get(TEST_ADMIN_USER).password_hash;
    db3.close();
    assert.equal(hashAfter, hashBefore, 'Existing admin account must not be overwritten without --reset-password');
  } finally {
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});

test('Legacy schema upgrade preserves empty experiences/education, missing experience section, custom rows, certifications, and project_media', async () => {
  const tmpDir = makeTempDir('pf-legacy-');
  const dbPath = path.join(tmpDir, 'legacy.db');
  const uploadDir = path.join(tmpDir, 'uploads');

  // Create a legacy v0 SQLite database mimicking older production schema
  const legacyDb = new DatabaseSync(dbPath);
  legacyDb.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT,
      title_id TEXT,
      subtitle TEXT,
      subtitle_id TEXT,
      content TEXT,
      content_id TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      year TEXT,
      role TEXT,
      tags TEXT,
      link TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE project_media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      media_type TEXT NOT NULL DEFAULT 'image',
      url TEXT NOT NULL,
      caption TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
    CREATE TABLE services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE experiences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL,
      position TEXT NOT NULL,
      period TEXT,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE education (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      degree TEXT NOT NULL,
      institution TEXT NOT NULL,
      period TEXT,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE about_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      value TEXT NOT NULL,
      label TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE notes (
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
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE certifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL
    );

    INSERT INTO certifications (id, title, issuer) VALUES (7, 'Legacy Cert', 'Old Issuer');
    INSERT INTO settings (key, value) VALUES ('brand_name', 'CustomBrand.'), ('custom_flag', 'preserve-me');
    INSERT INTO sections (id, slug, title, subtitle, content, sort_order, is_active)
      VALUES
        (10, 'hero', 'Custom Dev', 'Custom intro', 'Engineer', 1, 1),
        (11, 'projects', 'All Project', 'My work', '', 2, 1),
        (12, 'custom-manifesto', 'Custom Slug', 'Keep me', 'Keep body', 9, 1);
    -- Intentionally NO 'experience' section, 0 experiences, 0 education
    INSERT INTO projects (id, title, description, year, role, tags, sort_order, is_active)
      VALUES (42, 'Custom Draft Project', 'Keep draft state', '2025', 'Author', 'Flutter', 1, 0);
    INSERT INTO project_media (id, project_id, media_type, url, caption, sort_order, is_active)
      VALUES (99, 42, 'image', '/uploads/custom.webp', 'Keep gallery', 0, 1);
    INSERT INTO notes (id, slug, title, content, is_featured, sort_order, is_active)
      VALUES
        (5, 'nextjs-lcp', 'Cutting Next.js LCP by 60% with disciplined rendering', 'Some real content here.', 0, 1, 1),
        (6, 'custom-note', 'My Custom Note Title', 'Preserved custom content.', 1, 2, 1);
  `);
  legacyDb.close();

  let server;
  try {
    // First boot: upgrades legacy DB from v0 -> v2
    server = await startNextServer({ dbPath, uploadDir });
    const res1 = await fetch(`${server.baseUrl}/api/settings`);
    assert.equal(res1.status, 200);
    await server.stop();
    server = null;

    // Second boot: verify reopening upgraded DB is completely idempotent
    server = await startNextServer({ dbPath, uploadDir });
    const res2 = await fetch(`${server.baseUrl}/api/settings`);
    assert.equal(res2.status, 200);
    await server.stop();
    server = null;

    const upgraded = new DatabaseSync(dbPath);
    try {
      assert.equal(upgraded.prepare('PRAGMA user_version').get().user_version, 2);
      assert.equal(Object.values(upgraded.prepare('PRAGMA integrity_check').get())[0], 'ok');
      assert.deepEqual(upgraded.prepare('PRAGMA foreign_key_check').all(), []);

      // Empty experiences & education MUST remain empty (no reseed!)
      assert.equal(upgraded.prepare('SELECT COUNT(*) as c FROM experiences').get().c, 0);
      assert.equal(upgraded.prepare('SELECT COUNT(*) as c FROM education').get().c, 0);

      // Missing experience section MUST remain missing (no reseed!)
      assert.equal(
        upgraded.prepare("SELECT COUNT(*) as c FROM sections WHERE slug = 'experience'").get().c,
        0
      );

      // Custom section slug & custom settings MUST remain intact
      const customSec = upgraded
        .prepare("SELECT id, title FROM sections WHERE slug = 'custom-manifesto'")
        .get();
      assert.equal(customSec.id, 12);
      assert.equal(customSec.title, 'Custom Slug');

      const customSetting = upgraded
        .prepare("SELECT value FROM settings WHERE key = 'custom_flag'")
        .get();
      assert.equal(customSetting.value, 'preserve-me');

      // Legacy certifications table MUST NOT be dropped
      const certs = upgraded.prepare('SELECT id, title, issuer FROM certifications').all();
      assert.equal(certs.length, 1);
      assert.equal(certs[0].id, 7);
      assert.equal(certs[0].title, 'Legacy Cert');

      // Project ID=42, draft status (is_active=0), and project_media ID=99 MUST remain intact
      const proj = upgraded.prepare('SELECT id, title, is_active FROM projects WHERE id = 42').get();
      assert.equal(proj.id, 42);
      assert.equal(proj.is_active, 0);

      const media = upgraded
        .prepare('SELECT id, project_id, url FROM project_media WHERE project_id = 42')
        .all();
      assert.equal(media.length, 1);
      assert.equal(media[0].id, 99);
      assert.equal(media[0].url, '/uploads/custom.webp');

      // Targeted non-destructive normalization
      const projSec = upgraded.prepare("SELECT title FROM sections WHERE slug = 'projects'").get();
      assert.equal(projSec.title, 'All projects');

      const lcpNote = upgraded.prepare("SELECT title FROM notes WHERE slug = 'nextjs-lcp'").get();
      assert.equal(lcpNote.title, 'Improving Next.js LCP with disciplined rendering');

      const customNote = upgraded.prepare("SELECT title FROM notes WHERE slug = 'custom-note'").get();
      assert.equal(customNote.title, 'My Custom Note Title');
    } finally {
      upgraded.close();
    }
  } finally {
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});

test('Project + gallery save rolls back atomically when gallery insert fails', async () => {
  const tmpDir = makeTempDir('pf-tx-');
  const dbPath = path.join(tmpDir, 'tx.db');
  const uploadDir = path.join(tmpDir, 'uploads');

  let server;
  try {
    // Boot once to initialize schema, then add admin + fault-injection trigger
    server = await startNextServer({ dbPath, uploadDir });
    await server.stop();
    server = null;

    provisionAdmin(dbPath);

    const db = new DatabaseSync(dbPath);
    const beforeCount = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
    const origProj1 = db.prepare('SELECT id, title FROM projects WHERE id = 1').get();
    db.exec(`
      CREATE TRIGGER fail_bad_gallery_url
      BEFORE INSERT ON project_media
      WHEN NEW.url = '/uploads/trigger-rollback.webp'
      BEGIN
        SELECT RAISE(ABORT, 'simulated gallery insert failure');
      END;
    `);
    db.close();

    server = await startNextServer({ dbPath, uploadDir });
    const auth = await loginAdmin(server.baseUrl);
    assert.equal(auth.res.status, 200);

    // 1. POST rollback: gallery write fails -> parent project INSERT must roll back
    const postRes = await fetch(`${server.baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: auth.cookie },
      body: JSON.stringify({
        title: 'Should Rollback Create',
        description: 'Must not persist',
        media: [{ media_type: 'image', url: '/uploads/trigger-rollback.webp', caption: 'boom' }],
      }),
    });
    assert.equal(postRes.status, 500);

    // 2. PUT rollback: gallery write fails -> parent project UPDATE must roll back
    const putRes = await fetch(`${server.baseUrl}/api/projects/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: auth.cookie },
      body: JSON.stringify({
        title: 'Mutated Title That Must Rollback',
        media: [{ media_type: 'image', url: '/uploads/trigger-rollback.webp', caption: 'boom' }],
      }),
    });
    assert.equal(putRes.status, 500);

    await server.stop();
    server = null;

    const verifyDb = new DatabaseSync(dbPath);
    try {
      const afterCount = verifyDb.prepare('SELECT COUNT(*) as c FROM projects').get().c;
      assert.equal(afterCount, beforeCount, 'Project count must remain unchanged after failed POST');

      const afterProj1 = verifyDb.prepare('SELECT id, title FROM projects WHERE id = 1').get();
      assert.equal(afterProj1.title, origProj1.title, 'Project 1 title must roll back after failed PUT');

      assert.equal(Object.values(verifyDb.prepare('PRAGMA integrity_check').get())[0], 'ok');
      assert.deepEqual(verifyDb.prepare('PRAGMA foreign_key_check').all(), []);
    } finally {
      verifyDb.close();
    }
  } finally {
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});

test('Isolated copy of backed-up portfolio DB upgrades cleanly without data loss', async (t) => {
  const backupPath = process.env.TEST_BACKUP_DB;
  if (!backupPath || !fs.existsSync(backupPath)) {
    t.skip('TEST_BACKUP_DB not set');
    return;
  }

  const tmpDir = makeTempDir('pf-backup-');
  const dbPath = path.join(tmpDir, 'backup-copy.db');
  const uploadDir = path.join(tmpDir, 'uploads');
  fs.copyFileSync(backupPath, dbPath);

  let server;
  try {
    server = await startNextServer({ dbPath, uploadDir });
    const res = await fetch(`${server.baseUrl}/api/projects`);
    assert.equal(res.status, 200);
    await server.stop();
    server = null;

    const db = new DatabaseSync(dbPath);
    try {
      assert.equal(db.prepare('PRAGMA user_version').get().user_version, 2);
      assert.equal(Object.values(db.prepare('PRAGMA integrity_check').get())[0], 'ok');
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);

      assert.equal(db.prepare('SELECT COUNT(*) as c FROM projects').get().c, 3);
      assert.equal(db.prepare('SELECT COUNT(*) as c FROM project_media WHERE project_id = 1').get().c, 5);
      assert.equal(db.prepare('SELECT COUNT(*) as c FROM project_media WHERE project_id = 2').get().c, 3);
      assert.equal(db.prepare('SELECT COUNT(*) as c FROM experiences').get().c, 1);
      assert.equal(db.prepare('SELECT COUNT(*) as c FROM education').get().c, 2);
      assert.equal(db.prepare('SELECT COUNT(*) as c FROM skills').get().c, 8);
      assert.equal(db.prepare('SELECT COUNT(*) as c FROM admin_users').get().c, 1);
    } finally {
      db.close();
    }
  } finally {
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});
