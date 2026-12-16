import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  TEST_ADMIN_PASS,
  TEST_ADMIN_USER,
  loginAdmin,
  makeTempDir,
  provisionAdmin,
  removeDirSafe,
  startNextServer,
} from './helpers.mjs';

// Minimal valid 1x1 PNG binary
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

// Minimal ISO BMFF / MP4 ftyp header
const TINY_MP4 = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x18]),
  Buffer.from('ftypisom', 'ascii'),
  Buffer.from([0x00, 0x00, 0x02, 0x00]),
  Buffer.from('isomiso2', 'ascii'),
]);

test('Auth requires explicit JWT_SECRET, enforces login rate limit, and sets private no-store headers', async () => {
  const tmpDir = makeTempDir('pf-auth-');
  const dbPath = path.join(tmpDir, 'auth.db');
  const uploadDir = path.join(tmpDir, 'uploads');

  // 1. Server without JWT_SECRET fails closed
  let noSecretServer;
  try {
    noSecretServer = await startNextServer({ dbPath, uploadDir, jwtSecret: null });
    const loginRes = await fetch(`${noSecretServer.baseUrl}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: TEST_ADMIN_USER, password: TEST_ADMIN_PASS }),
    });
    assert.equal(loginRes.status, 500);
    assert.equal(loginRes.headers.get('cache-control'), 'private, no-store');
  } finally {
    if (noSecretServer) await noSecretServer.stop();
  }

  // 2. Server with explicit JWT_SECRET and provisioned admin enforces login rate limit
  provisionAdmin(dbPath, TEST_ADMIN_USER, TEST_ADMIN_PASS);
  let server;
  try {
    server = await startNextServer({
      dbPath,
      uploadDir,
      extraEnv: { TRUST_PROXY_HEADERS: 'true' },
    });

    for (let i = 0; i < 5; i += 1) {
      const bad = await loginAdmin(server.baseUrl, TEST_ADMIN_USER, 'WrongPassword!123', {
        'x-forwarded-for': '203.0.113.10',
      });
      assert.equal(bad.res.status, 401);
      assert.equal(bad.res.headers.get('cache-control'), 'private, no-store');
    }

    // 6th attempt from same IP is rate limited with 429 + Retry-After
    const blocked = await loginAdmin(server.baseUrl, TEST_ADMIN_USER, TEST_ADMIN_PASS, {
      'x-forwarded-for': '203.0.113.10',
    });
    assert.equal(blocked.res.status, 429);
    assert.ok(Number(blocked.res.headers.get('retry-after')) > 0);

    // Different trusted IP can still log in with valid credentials
    const ok = await loginAdmin(server.baseUrl, TEST_ADMIN_USER, TEST_ADMIN_PASS, {
      'x-forwarded-for': '203.0.113.11',
    });
    assert.equal(ok.res.status, 200);
    assert.ok(ok.cookie.startsWith('admin_token='));
    assert.equal(ok.res.headers.get('cache-control'), 'private, no-store');
  } finally {
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});

test('CRUD, collection + [id] updates, reorder, delete for all 6 entities, and retired certifications cleanup', async () => {
  const tmpDir = makeTempDir('pf-crud-');
  const dbPath = path.join(tmpDir, 'crud.db');
  const uploadDir = path.join(tmpDir, 'uploads');

  let server;
  try {
    server = await startNextServer({ dbPath, uploadDir });
    await server.stop();
    server = null;

    provisionAdmin(dbPath);
    server = await startNextServer({ dbPath, uploadDir });
    const { cookie } = await loginAdmin(server.baseUrl);
    assert.ok(cookie);

    const authHeaders = { 'Content-Type': 'application/json', Cookie: cookie };

    // Retired certifications API returns 404 and reorder rejects certifications
    const certGet = await fetch(`${server.baseUrl}/api/certifications`);
    assert.equal(certGet.status, 404);
    const certReorder = await fetch(`${server.baseUrl}/api/reorder`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ table: 'certifications', items: [{ id: 1, sort_order: 0 }] }),
    });
    assert.equal(certReorder.status, 400);

    // 1. Sections: POST -> GET -> PUT collection -> PUT [id] -> DELETE
    const secCreate = await fetch(`${server.baseUrl}/api/sections`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'test-section',
        title: 'Initial Title',
        subtitle: 'Initial Sub',
        content: 'Initial Body',
        image_url: '',
        sort_order: 99,
        is_active: 1,
      }),
    });
    assert.equal(secCreate.status, 200);
    const { id: secId } = await secCreate.json();
    assert.ok(secId > 0);

    const secPutCol = await fetch(`${server.baseUrl}/api/sections`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        id: secId,
        slug: 'test-section',
        title: 'Updated via Collection',
        subtitle: 'Sub 2',
        content: 'Body 2',
        image_url: '',
        sort_order: 99,
        is_active: 1,
      }),
    });
    assert.equal(secPutCol.status, 200);

    const secPutId = await fetch(`${server.baseUrl}/api/sections/${secId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'test-section',
        title: 'Updated via [id]',
        subtitle: 'Sub 3',
        content: 'Body 3',
        image_url: '',
        sort_order: 99,
        is_active: 1,
      }),
    });
    assert.equal(secPutId.status, 200);

    const secRead = await fetch(`${server.baseUrl}/api/sections?slug=test-section`);
    assert.equal(secRead.status, 200);
    assert.equal((await secRead.json()).title, 'Updated via [id]');

    const secDel = await fetch(`${server.baseUrl}/api/sections/${secId}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(secDel.status, 200);

    // 2-6. Capabilities (services), Experiences, Education, Skills, About Stats
    const entitySpecs = [
      {
        name: 'services',
        endpoint: '/api/services',
        reorderTable: 'services',
        createBody: { title: 'API Architecture', description: 'Clean REST', timeline: 'Laravel', visual_theme: 'backend' },
        updateColBody: { title: 'API Arch v2', description: 'Clean REST v2', timeline: 'Laravel', visual_theme: 'backend' },
        updateIdBody: { title: 'API Arch v3', description: 'Clean REST v3', timeline: 'Node.js', visual_theme: 'backend' },
        checkField: 'title',
        expectedVal: 'API Arch v3',
      },
      {
        name: 'experiences',
        endpoint: '/api/experiences',
        reorderTable: 'experiences',
        createBody: { company: 'Test Corp', position: 'Backend Engineer', period: '2026', description: 'Shipped APIs' },
        updateColBody: { company: 'Test Corp', position: 'Senior Backend', period: '2026', description: 'Shipped APIs v2' },
        updateIdBody: { company: 'Test Corp', position: 'Staff Backend', period: '2026', description: 'Shipped APIs v3' },
        checkField: 'position',
        expectedVal: 'Staff Backend',
      },
      {
        name: 'education',
        endpoint: '/api/education',
        reorderTable: 'education',
        createBody: { degree: 'M.Sc. Computer Science', institution: 'Test Univ', period: '2026', description: 'Distributed Systems' },
        updateColBody: { degree: 'M.Sc. CS v2', institution: 'Test Univ', period: '2026', description: 'Systems' },
        updateIdBody: { degree: 'M.Sc. CS v3', institution: 'Test Univ', period: '2026', description: 'Systems v3' },
        checkField: 'degree',
        expectedVal: 'M.Sc. CS v3',
      },
      {
        name: 'skills',
        endpoint: '/api/skills',
        reorderTable: 'skills',
        createBody: { title: 'TypeScript', description: 'Strict types', badge: 'TS', show_in_hero: 1, is_active: 1 },
        updateColBody: { title: 'TypeScript 5', description: 'Strict types v2', badge: 'TS', show_in_hero: 0, is_active: 1 },
        updateIdBody: { title: 'TypeScript 5.x', description: 'Strict types v3', badge: 'TS', show_in_hero: 1, is_active: 1 },
        checkField: 'title',
        expectedVal: 'TypeScript 5.x',
      },
      {
        name: 'about_stats',
        endpoint: '/api/about-stats',
        reorderTable: 'about_stats',
        createBody: { value: '99.9%', label: 'Uptime' },
        updateColBody: { value: '99.95%', label: 'API Uptime' },
        updateIdBody: { value: '99.99%', label: 'Service Uptime' },
        checkField: 'label',
        expectedVal: 'Service Uptime',
      },
    ];

    for (const spec of entitySpecs) {
      const createRes = await fetch(`${server.baseUrl}${spec.endpoint}`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(spec.createBody),
      });
      assert.equal(createRes.status, 200, `${spec.name} POST should succeed`);
      const { id } = await createRes.json();
      assert.ok(id > 0);

      const putColRes = await fetch(`${server.baseUrl}${spec.endpoint}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ id, ...spec.updateColBody }),
      });
      assert.equal(putColRes.status, 200, `${spec.name} collection PUT should succeed`);

      const putIdRes = await fetch(`${server.baseUrl}${spec.endpoint}/${id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(spec.updateIdBody),
      });
      assert.equal(putIdRes.status, 200, `${spec.name} [id] PUT should succeed`);

      const reorderRes = await fetch(`${server.baseUrl}/api/reorder`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ table: spec.reorderTable, items: [{ id: Number(id), sort_order: 42 }] }),
      });
      assert.equal(reorderRes.status, 200, `${spec.name} reorder should succeed`);

      const listRes = await fetch(`${server.baseUrl}${spec.endpoint}?all=1`, {
        headers: { Cookie: cookie },
      });
      assert.equal(listRes.status, 200);
      assert.equal(listRes.headers.get('cache-control'), 'private, no-store');
      const rows = await listRes.json();
      const saved = rows.find((r) => Number(r.id) === Number(id));
      assert.ok(saved, `${spec.name} created row should be readable`);
      assert.equal(saved[spec.checkField], spec.expectedVal);
      assert.equal(saved.sort_order, 42);

      const delRes = await fetch(`${server.baseUrl}${spec.endpoint}/${id}`, {
        method: 'DELETE',
        headers: { Cookie: cookie },
      });
      assert.equal(delRes.status, 200, `${spec.name} DELETE should succeed`);
    }
  } finally {
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});

test('Draft visibility, TEST project unpublish, upload security (no SVG/MKV), UPLOAD_DIR serving, contact rate limits, and SSR/metadata/404', async () => {
  const tmpDir = makeTempDir('pf-e2e-');
  const dbPath = path.join(tmpDir, 'working.db');
  const uploadDir = path.join(tmpDir, 'uploads');
  fs.mkdirSync(uploadDir, { recursive: true });

  const backupPath = process.env.TEST_BACKUP_DB;
  if (backupPath && fs.existsSync(backupPath)) {
    fs.copyFileSync(backupPath, dbPath);
  }

  let server;
  try {
    server = await startNextServer({ dbPath, uploadDir });
    await server.stop();
    server = null;

    provisionAdmin(dbPath, TEST_ADMIN_USER, TEST_ADMIN_PASS);
    server = await startNextServer({
      dbPath,
      uploadDir,
      extraEnv: { TRUST_PROXY_HEADERS: 'true' },
    });

    const { cookie } = await loginAdmin(server.baseUrl);
    assert.ok(cookie);

    // --- 1. Unpublish TEST project (or create + unpublish if running without backup) ---
    const adminProjsRes = await fetch(`${server.baseUrl}/api/projects?all=1`, {
      headers: { Cookie: cookie },
    });
    assert.equal(adminProjsRes.headers.get('cache-control'), 'private, no-store');
    const adminProjs = await adminProjsRes.json();
    let testProj = adminProjs.find((p) => p.title === 'TEST');
    if (!testProj) {
      const created = await fetch(`${server.baseUrl}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ title: 'TEST', is_active: 1 }),
      });
      const { id } = await created.json();
      testProj = { id, title: 'TEST' };
    }

    // Unpublish TEST via CMS API
    const unpubRes = await fetch(`${server.baseUrl}/api/projects/${testProj.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ title: 'TEST', is_active: 0 }),
    });
    assert.equal(unpubRes.status, 200);

    // Public API hides TEST (list & detail 404)
    const pubProjs = await (await fetch(`${server.baseUrl}/api/projects`)).json();
    assert.ok(!pubProjs.some((p) => p.id === testProj.id), 'Unpublished TEST must not appear in public list');
    const pubDetail = await fetch(`${server.baseUrl}/api/projects/${testProj.id}`);
    assert.equal(pubDetail.status, 404);

    // Authenticated admin can still see draft TEST (with private, no-store)
    const adminDetail = await fetch(`${server.baseUrl}/api/projects/${testProj.id}`, {
      headers: { Cookie: cookie },
    });
    assert.equal(adminDetail.status, 200);
    assert.equal(adminDetail.headers.get('cache-control'), 'private, no-store');

    // Public SSR pages hide TEST and /projects/<testId> returns HTTP 404
    const homeHtml = await (await fetch(`${server.baseUrl}/`)).text();
    assert.ok(!homeHtml.includes('>TEST<'), 'Home SSR must not render unpublished TEST');
    assert.ok(homeHtml.includes('FoodLAB'), 'Home SSR must render actual DB project FoodLAB');
    assert.ok(!homeHtml.includes('PulsePay'), 'Home SSR must never render demo fallback PulsePay');
    assert.ok(!homeHtml.includes('Dimas Pratama'), 'Home SSR must never render demo testimonial');

    const testProjPage = await fetch(`${server.baseUrl}/projects/${testProj.id}`);
    assert.equal(testProjPage.status, 404, 'Unpublished project detail page must return HTTP 404');

    // --- 2. Draft Note hidden from public API & SSR 404, visible to admin ---
    const draftNoteCreate = await fetch(`${server.baseUrl}/api/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        title: 'Private Draft Note',
        slug: 'private-draft-note',
        category: 'Backend',
        excerpt: 'Secret draft',
        content: 'Draft body text.',
        is_active: 0,
      }),
    });
    assert.equal(draftNoteCreate.status, 200);
    const { id: draftNoteId } = await draftNoteCreate.json();

    assert.equal((await fetch(`${server.baseUrl}/api/notes/${draftNoteId}`)).status, 404);
    assert.equal((await fetch(`${server.baseUrl}/api/notes?slug=private-draft-note`)).status, 404);
    assert.equal((await fetch(`${server.baseUrl}/notes/private-draft-note`)).status, 404);

    const adminDraftNote = await fetch(`${server.baseUrl}/api/notes/${draftNoteId}`, {
      headers: { Cookie: cookie },
    });
    assert.equal(adminDraftNote.status, 200);
    assert.equal(adminDraftNote.headers.get('cache-control'), 'private, no-store');

    // Publish draft note -> immediately visible on public API & SSR 200
    const pubNoteRes = await fetch(`${server.baseUrl}/api/notes/${draftNoteId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        title: 'Published Engineering Note',
        slug: 'private-draft-note',
        category: 'Backend',
        excerpt: 'Now published',
        content: 'Published body text for verification.',
        is_active: 1,
      }),
    });
    assert.equal(pubNoteRes.status, 200);
    const noteDetailSsr = await fetch(`${server.baseUrl}/notes/private-draft-note`);
    assert.equal(noteDetailSsr.status, 200);
    const noteHtml = await noteDetailSsr.text();
    assert.ok(noteHtml.includes('Published Engineering Note'));
    assert.ok(noteHtml.includes('https://portfolio.example.test/notes/private-draft-note'));

    // --- 3. Dynamic metadata, canonical & OG URLs (not LinkedIn) ---
    const proj1Res = await fetch(`${server.baseUrl}/projects/1`);
    assert.equal(proj1Res.status, 200);
    const proj1Html = await proj1Res.text();
    assert.ok(proj1Html.includes('<title>FoodLAB'));
    assert.ok(proj1Html.includes('https://portfolio.example.test/projects/1'));
    assert.ok(!proj1Html.includes('property="og:url" content="https://www.linkedin.com'));

    // Missing project & note return HTTP 404
    assert.equal((await fetch(`${server.baseUrl}/projects/999999`)).status, 404);
    assert.equal((await fetch(`${server.baseUrl}/notes/non-existent-slug`)).status, 404);

    // --- 4. Uploads: raster PNG -> webp + MP4 allowed; SVG & MKV rejected; raw SVG never served ---
    const pngForm = new FormData();
    pngForm.append('file', new Blob([TINY_PNG], { type: 'image/png' }), 'test.png');
    const pngUpload = await fetch(`${server.baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Cookie: cookie },
      body: pngForm,
    });
    assert.equal(pngUpload.status, 200);
    const pngJson = await pngUpload.json();
    assert.ok(pngJson.url.endsWith('.webp'));
    assert.equal(pngJson.media_type, 'image');
    // File actually written into isolated UPLOAD_DIR and served via /uploads/...
    const savedFilename = path.basename(pngJson.url);
    assert.ok(fs.existsSync(path.join(uploadDir, savedFilename)));
    const servedPng = await fetch(`${server.baseUrl}${pngJson.url}`);
    assert.equal(servedPng.status, 200);
    assert.equal(servedPng.headers.get('content-type'), 'image/webp');

    const mp4Form = new FormData();
    mp4Form.append('file', new Blob([TINY_MP4], { type: 'video/mp4' }), 'demo.mp4');
    const mp4Upload = await fetch(`${server.baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Cookie: cookie },
      body: mp4Form,
    });
    assert.equal(mp4Upload.status, 200);
    const mp4Json = await mp4Upload.json();
    assert.ok(mp4Json.url.endsWith('.mp4'));
    assert.equal(mp4Json.media_type, 'video');

    // Reject SVG upload
    const svgForm = new FormData();
    svgForm.append('file', new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], { type: 'image/svg+xml' }), 'xss.svg');
    const svgUpload = await fetch(`${server.baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Cookie: cookie },
      body: svgForm,
    });
    assert.equal(svgUpload.status, 400);

    // Reject disguised SVG claiming image/png
    const fakePngForm = new FormData();
    fakePngForm.append('file', new Blob(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], { type: 'image/png' }), 'disguised.png');
    const fakePngUpload = await fetch(`${server.baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Cookie: cookie },
      body: fakePngForm,
    });
    assert.equal(fakePngUpload.status, 400);

    // Reject MKV upload
    const mkvForm = new FormData();
    mkvForm.append('file', new Blob([Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0])], { type: 'video/x-matroska' }), 'clip.mkv');
    const mkvUpload = await fetch(`${server.baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Cookie: cookie },
      body: mkvForm,
    });
    assert.equal(mkvUpload.status, 400);

    // Even if a legacy .svg or .mkv exists on disk in UPLOAD_DIR, serving returns 404
    fs.writeFileSync(path.join(uploadDir, 'legacy.svg'), '<svg></svg>');
    fs.writeFileSync(path.join(uploadDir, 'legacy.mkv'), 'mkv');
    assert.equal((await fetch(`${server.baseUrl}/uploads/legacy.svg`)).status, 404);
    assert.equal((await fetch(`${server.baseUrl}/uploads/legacy.mkv`)).status, 404);

    // --- 5. Contact API: invalid requests don't consume quota; per-client isolated from other clients ---
    for (let i = 0; i < 6; i += 1) {
      const invalidRes = await fetch(`${server.baseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
        body: JSON.stringify({ name: '', email: 'not-an-email', message: '' }),
      });
      assert.equal(invalidRes.status, 400);
    }

    // Same client still gets full 5 valid submits
    for (let i = 0; i < 5; i += 1) {
      const validRes = await fetch(`${server.baseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
        body: JSON.stringify({
          name: `Client A ${i}`,
          email: 'clienta@example.test',
          subject: 'Hello',
          message: `Valid message ${i}`,
        }),
      });
      assert.equal(validRes.status, 200);
    }

    // 6th valid submit from Client A is rate limited (429)
    const clientABlocked = await fetch(`${server.baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
      body: JSON.stringify({
        name: 'Client A 6',
        email: 'clienta@example.test',
        subject: 'Hello',
        message: 'Over per-client quota',
      }),
    });
    assert.equal(clientABlocked.status, 429);

    // Client B (different trusted IP) is NOT blocked by Client A
    const clientBOk = await fetch(`${server.baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
      body: JSON.stringify({
        name: 'Client B',
        email: 'clientb@example.test',
        subject: 'Hello from B',
        message: 'Independent client message',
      }),
    });
    assert.equal(clientBOk.status, 200);

    // Verify stored messages are readable by admin with private, no-store
    const inboxRes = await fetch(`${server.baseUrl}/api/contact`, {
      headers: { Cookie: cookie },
    });
    assert.equal(inboxRes.status, 200);
    assert.equal(inboxRes.headers.get('cache-control'), 'private, no-store');
    const inbox = await inboxRes.json();
    assert.ok(inbox.some((m) => m.name === 'Client B'));
  } finally {
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});

test('Public pages render clean empty state and error state without demo fallback content', async () => {
  const tmpDir = makeTempDir('pf-empty-err-');
  const dbPath = path.join(tmpDir, 'empty.db');
  const uploadDir = path.join(tmpDir, 'uploads');

  // 1. Empty tables test
  let server;
  try {
    server = await startNextServer({ dbPath, uploadDir });
    await server.stop();
    server = null;

    const db = new DatabaseSync(dbPath);
    db.exec(`
      DELETE FROM projects;
      DELETE FROM notes;
      DELETE FROM experiences;
      DELETE FROM education;
      DELETE FROM about_stats;
      DELETE FROM services;
      DELETE FROM skills;
      DELETE FROM faqs;
    `);
    db.close();

    server = await startNextServer({ dbPath, uploadDir });
    for (const route of ['/', '/projects', '/about', '/notes', '/contact']) {
      const res = await fetch(`${server.baseUrl}${route}`);
      assert.equal(res.status, 200, `${route} must return 200 on empty DB`);
      const html = await res.text();
      assert.ok(!html.includes('PulsePay'), `${route} must not render demo PulsePay`);
      assert.ok(!html.includes('TrackFlow'), `${route} must not render demo TrackFlow`);
      assert.ok(!html.includes('Dimas Pratama'), `${route} must not render demo quote`);
      assert.ok(!html.includes('300+'), `${route} must not render demo fallback stats`);
    }

    const homeHtml = await (await fetch(`${server.baseUrl}/`)).text();
    assert.ok(homeHtml.includes('No published projects yet.'));
    assert.ok(!homeHtml.includes('>Core tech stack<'), 'Core tech stack must hide when 0 skills');
    assert.ok(!homeHtml.includes('>Engineering notes</h2>'), 'Notes preview must hide when 0 featured notes');
    assert.ok(!homeHtml.includes('>All notes<'), 'All notes CTA must hide when 0 featured notes');

    await server.stop();
    server = null;
  } finally {
    if (server) await server.stop();
  }

  // 2. Corrupted / unreadable DB error state test
  const badDbPath = path.join(tmpDir, 'corrupt.db');
  fs.writeFileSync(badDbPath, 'not a valid sqlite database file');
  try {
    server = await startNextServer({ dbPath: badDbPath, uploadDir });
    const homeRes = await fetch(`${server.baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes('could not be loaded'), 'Error state must be displayed on DB read failure');
    assert.ok(!homeHtml.includes('PulsePay'), 'DB failure must not fall back to demo projects');
  } finally {
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});
