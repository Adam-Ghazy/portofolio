import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import {
  TEST_ADMIN_PASS,
  TEST_ADMIN_USER,
  getFreePort,
  loginAdmin,
  makeTempDir,
  provisionAdmin,
  removeDirSafe,
  startNextServer,
} from './helpers.mjs';

function findBrowserExecutable() {
  const candidates = [
    process.env.BROWSER_BIN,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  return null;
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }

  async goto(url) {
    await this.send('Page.navigate', { url });
    await this.waitForLoad();
  }

  async waitForLoad() {
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      const state = await this.evaluate('document.readyState');
      if (state === 'complete') {
        await new Promise((r) => setTimeout(r, 250));
        return;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
  }

  async setViewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
    });
  }

  async close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function launchBrowser() {
  const bin = findBrowserExecutable();
  if (!bin) throw new Error('No Chromium/Edge browser binary found');
  const debugPort = await getFreePort();
  const userDataDir = makeTempDir('pf-cdp-profile-');

  const proc = spawn(
    bin,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--no-first-run',
      '--remote-debugging-address=127.0.0.1',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  let browserErr = '';
  proc.stderr.on('data', (d) => {
    browserErr += d.toString();
  });

  const deadline = Date.now() + 15_000;
  let targetWsUrl = null;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      killBrowser(proc, userDataDir);
      throw new Error(`Browser exited early (${proc.exitCode}): ${browserErr}`);
    }
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) {
        targetWsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch {
      // wait until CDP port opens
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  if (!targetWsUrl) {
    killBrowser(proc, userDataDir);
    throw new Error(`Failed to connect to headless browser CDP on port ${debugPort}: ${browserErr}`);
  }

  const ws = new WebSocket(targetWsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  const cdp = new CdpClient(ws);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  return {
    cdp,
    browserName: path.basename(bin),
    close: async () => {
      await cdp.close();
      killBrowser(proc, userDataDir);
    },
  };
}

function killBrowser(proc, userDataDir) {
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore', timeout: 5000 });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    try {
      proc.kill('SIGKILL');
    } catch {
      // ignore
    }
  }
  try {
    proc.stdout?.destroy();
    proc.stderr?.destroy();
    proc.unref();
  } catch {
    // ignore
  }
  removeDirSafe(userDataDir);
}

test('Browser E2E: Hero typewriter untouched, CMS-driven stack states, mobile overflow, Home order, links, a11y, reduced motion, and Contact form', async () => {
  const tmpDir = makeTempDir('pf-browser-');
  const dbPath = path.join(tmpDir, 'browser.db');
  const uploadDir = path.join(tmpDir, 'uploads');
  fs.mkdirSync(uploadDir, { recursive: true });

  const backupPath = process.env.TEST_BACKUP_DB;
  if (backupPath && fs.existsSync(backupPath)) {
    fs.copyFileSync(backupPath, dbPath);
  }
  const backupUploads = process.env.TEST_BACKUP_UPLOADS;
  if (backupUploads && fs.existsSync(backupUploads)) {
    for (const file of fs.readdirSync(backupUploads)) {
      if (!file.endsWith('.svg') && !file.endsWith('.mkv')) {
        fs.copyFileSync(path.join(backupUploads, file), path.join(uploadDir, file));
      }
    }
  }

  let server;
  let browser;
  try {
    server = await startNextServer({ dbPath, uploadDir });
    await server.stop();
    server = null;

    provisionAdmin(dbPath, TEST_ADMIN_USER, TEST_ADMIN_PASS);
    server = await startNextServer({ dbPath, uploadDir });

    const { cookie } = await loginAdmin(server.baseUrl);
    assert.ok(cookie);
    const authHeaders = { 'Content-Type': 'application/json', Cookie: cookie };

    // Unpublish TEST project via CMS API so Home reflects real curated portfolio
    const allProjects = await (
      await fetch(`${server.baseUrl}/api/projects?all=1`, { headers: { Cookie: cookie } })
    ).json();
    const testProj = allProjects.find((p) => p.title === 'TEST');
    if (testProj) {
      await fetch(`${server.baseUrl}/api/projects/${testProj.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ title: 'TEST', is_active: 0 }),
      });
    }

    browser = await launchBrowser();
    const { cdp } = browser;

    // =========================================================================
    // 1. DESKTOP (1440x900): Hero typewriter, Home order, links, Footer, Stack
    // =========================================================================
    await cdp.setViewport(1440, 900, false);
    await cdp.goto(`${server.baseUrl}/`);

    // Verify Hero typewriter starts on Mobile Developer with caret and cycles to Frontend Developer
    const heroInitial = await cdp.evaluate(`(() => {
      const h1 = document.querySelector('h1');
      const caret = document.querySelector('.pf-caret');
      return { text: h1 ? h1.innerText : '', hasCaret: Boolean(caret) };
    })()`);
    assert.ok(heroInitial.text.includes('Mobile Developer'), `Expected initial role Mobile Developer, got: ${heroInitial.text}`);
    assert.equal(heroInitial.hasCaret, true, 'Hero typewriter caret (.pf-caret) must be present');

    // Wait for typewriter to delete Mobile Developer (2200ms pause + ~700ms delete + ~400ms pause + type Frontend Developer)
    let sawNextRole = false;
    let observedStates = [heroInitial.text];
    const deadline = Date.now() + 7000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 300));
      const t = await cdp.evaluate(`document.querySelector('h1')?.innerText || ''`);
      observedStates.push(t);
      if (t.includes('Frontend')) {
        sawNextRole = true;
        break;
      }
    }
    assert.equal(
      sawNextRole,
      true,
      `Hero typewriter must cycle to Frontend Developer; observed: ${observedStates.slice(-4).join(' | ')}`
    );

    // Verify Home section order & content (no Areas of Focus, no Workflow, no Main stack in About)
    const homeCheck = await cdp.evaluate(`(() => {
      const main = document.querySelector('main#main-content');
      const sections = Array.from(main.querySelectorAll(':scope > div > section'));
      const headings = sections.map((s) => {
        const h = s.querySelector('h1, h2');
        if (h) return h.innerText.trim();
        const p = s.querySelector('p');
        return p ? p.innerText.trim() : '';
      });
      const bodyText = main.innerText;
      const projectCardLinks = Array.from(sections[1]?.querySelectorAll('article a[href^="/projects/"]') || []).map(a => a.getAttribute('href'));
      const expCta = Array.from(main.querySelectorAll('a')).find(a => a.innerText.includes('View experience & education'));
      const noteCards = Array.from(main.querySelectorAll('a[href^="/notes/"]')).filter(a => a.closest('article'));
      const footer = document.querySelector('footer');
      const footerMailtoLinks = Array.from(footer.querySelectorAll('a[href^="mailto:"]'));
      const footerPrimaryCta = Array.from(footer.querySelectorAll('a.pf-btn-lime'));
      const coreStackLabel = Array.from(sections[0].querySelectorAll('p')).find(p => p.innerText.trim().toLowerCase() === 'core tech stack');
      const coreStackItems = coreStackLabel
        ? Array.from(coreStackLabel.nextElementSibling.querySelectorAll('span')).map(s => s.innerText.trim())
        : [];
      return {
        headings,
        hasMainStackInAbout: bodyText.includes('Main stack'),
        hasAreasOfFocus: bodyText.includes('Areas of focus'),
        hasWorkflow: bodyText.includes('How I build software'),
        hasTestProject: bodyText.includes('\\nTEST\\n') || projectCardLinks.some(h => h.endsWith('/21')),
        hasPtInka: bodyText.includes('PT. Industri Kereta Api'),
        projectCardLinks,
        expCtaHref: expCta ? expCta.getAttribute('href') : null,
        noteCardCount: noteCards.length,
        footerMailtoCount: footerMailtoLinks.length,
        footerPrimaryCtaCount: footerPrimaryCta.length,
        coreStackItems,
        overflowDesktop: document.documentElement.scrollWidth > window.innerWidth,
      };
    })()`);

    assert.equal(homeCheck.overflowDesktop, false, 'Desktop Home must have no horizontal overflow');
    assert.ok(homeCheck.headings[0].includes("Hello, I'm"), 'Section 1 must be Hero');
    assert.equal(homeCheck.headings[1], 'Selected projects', 'Section 2 must be Selected projects');
    assert.ok(homeCheck.headings[2].toLowerCase().includes('about'), 'Section 3 must be About Me');
    assert.equal(homeCheck.headings[3], 'Experience', 'Section 4 must be Experience');
    assert.equal(homeCheck.headings[4], 'Engineering notes', 'Section 5 must be Engineering notes (featured)');
    assert.equal(homeCheck.hasMainStackInAbout, false, 'About Me on Home must NOT duplicate Main stack');
    assert.equal(homeCheck.hasAreasOfFocus, false, 'Areas of focus must NOT be on Home');
    assert.equal(homeCheck.hasWorkflow, false, 'Generic workflow must NOT be on Home');
    assert.equal(homeCheck.hasTestProject, false, 'Unpublished TEST project must NOT appear on Home');
    assert.equal(homeCheck.hasPtInka, true, 'Home Experience must highlight PT. Industri Kereta Api');
    assert.equal(homeCheck.expCtaHref, '/about#experience', 'Experience CTA must link to /about#experience');
    assert.ok(homeCheck.projectCardLinks.length >= 2, 'Project cards must be real <a> links');
    assert.ok(homeCheck.noteCardCount >= 1 && homeCheck.noteCardCount <= 2, `Home notes preview must show 1-2 featured notes, got ${homeCheck.noteCardCount}`);
    assert.equal(homeCheck.footerPrimaryCtaCount, 1, 'Footer must have 1 primary CTA');
    assert.equal(homeCheck.footerMailtoCount, 1, 'Footer must have 1 email link');
    assert.ok(homeCheck.coreStackItems.includes('Flutter'));
    assert.ok(!homeCheck.coreStackItems.includes('Docker'), 'Docker (show_in_hero=0) must not appear in Hero stack');

    // =========================================================================
    // 2. HERO STACK CMS STATES: mixed active/inactive, reorder, all off
    // =========================================================================
    const allSkills = await (
      await fetch(`${server.baseUrl}/api/skills?all=1`, { headers: { Cookie: cookie } })
    ).json();
    const flutter = allSkills.find((s) => s.title === 'Flutter');
    const dart = allSkills.find((s) => s.title === 'Dart');
    const laravel = allSkills.find((s) => s.title === 'Laravel');
    assert.ok(flutter && dart && laravel);

    // 2a. Mixed active/inactive: set Dart is_active=0 (while show_in_hero=1) -> must disappear
    await fetch(`${server.baseUrl}/api/skills/${dart.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ ...dart, is_active: 0, show_in_hero: 1 }),
    });
    // 2b. Reorder via CMS: put Laravel before Flutter
    await fetch(`${server.baseUrl}/api/reorder`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        table: 'skills',
        items: [
          { id: laravel.id, sort_order: 0 },
          { id: flutter.id, sort_order: 1 },
        ],
      }),
    });

    await cdp.goto(`${server.baseUrl}/`);
    const reorderedStack = await cdp.evaluate(`(() => {
      const hero = document.querySelector('.pf-hero');
      const label = Array.from(hero.querySelectorAll('p')).find(p => p.innerText.trim().toLowerCase() === 'core tech stack');
      return label ? Array.from(label.nextElementSibling.querySelectorAll('span')).map(s => s.innerText.trim()) : [];
    })()`);
    assert.ok(!reorderedStack.includes('Dart'), 'Inactive skill with show_in_hero=1 must NOT render');
    assert.equal(reorderedStack[0], 'Laravel', 'Reordered skill Laravel must appear first');
    assert.equal(reorderedStack[1], 'Flutter', 'Reordered skill Flutter must appear second');

    // 2c. All show_in_hero=0 -> BOTH label and block completely hidden
    for (const s of allSkills) {
      await fetch(`${server.baseUrl}/api/skills/${s.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ ...s, show_in_hero: 0 }),
      });
    }
    await cdp.goto(`${server.baseUrl}/`);
    const hiddenStack = await cdp.evaluate(`(() => {
      const hero = document.querySelector('.pf-hero');
      return hero.innerText.toLowerCase().includes('core tech stack');
    })()`);
    assert.equal(hiddenStack, false, 'Core tech stack label and block must be hidden when no skill is selected');

    // Restore skills active + show_in_hero for mobile wrapping check
    for (const s of allSkills) {
      await fetch(`${server.baseUrl}/api/skills/${s.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(s),
      });
    }

    // =========================================================================
    // 3. MOBILE (375x812): wrapping without overflow & closed menu Tab exclusion
    // =========================================================================
    await cdp.setViewport(375, 812, true);
    await cdp.goto(`${server.baseUrl}/`);

    const mobileCheck = await cdp.evaluate(`(() => {
      const hero = document.querySelector('.pf-hero');
      const label = Array.from(hero.querySelectorAll('p')).find(p => p.innerText.trim().toLowerCase() === 'core tech stack');
      const spans = label ? Array.from(label.nextElementSibling.querySelectorAll('span')) : [];
      const tops = new Set(spans.map(s => Math.round(s.getBoundingClientRect().top)));
      const anyClipped = spans.some(s => s.getBoundingClientRect().right > window.innerWidth + 1);
      const mobileMenu = document.getElementById('pf-mobile-menu');
      const menuLinks = mobileMenu ? Array.from(mobileMenu.querySelectorAll('a')) : [];
      const closedMenuFocusable = menuLinks.some(a => a.tabIndex >= 0 && !mobileMenu.hidden);
      return {
        overflowMobile: document.documentElement.scrollWidth > window.innerWidth,
        wrappedLines: tops.size,
        anyClipped,
        mobileMenuHiddenWhenClosed: Boolean(mobileMenu?.hidden),
        closedMenuFocusable,
      };
    })()`);
    assert.equal(mobileCheck.overflowMobile, false, 'Mobile 375px Home must have zero horizontal overflow');
    assert.ok(mobileCheck.wrappedLines >= 2, 'Core tech stack should wrap cleanly onto multiple lines at 375px');
    assert.equal(mobileCheck.anyClipped, false, 'No Core tech stack item may clip past viewport right edge');
    assert.equal(mobileCheck.mobileMenuHiddenWhenClosed, true, 'Closed mobile menu must have hidden attribute');
    assert.equal(mobileCheck.closedMenuFocusable, false, 'Closed mobile menu links must not be in Tab order');

    // Open mobile menu -> verify it becomes visible and focusable
    const openMenuCheck = await cdp.evaluate(`(async () => {
      const toggle = document.querySelector('.pf-menu-toggle');
      toggle.click();
      await new Promise((r) => setTimeout(r, 100));
      const mobileMenu = document.getElementById('pf-mobile-menu');
      const menuLinks = Array.from(mobileMenu.querySelectorAll('a'));
      const openState = {
        expanded: toggle.getAttribute('aria-expanded'),
        hidden: mobileMenu.hidden,
        focusableCount: menuLinks.filter(a => a.tabIndex >= 0).length,
      };
      // Close menu again via Escape key and verify it returns to closed state
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise((r) => setTimeout(r, 100));
      return {
        ...openState,
        closedAfterEsc: mobileMenu.hidden && toggle.getAttribute('aria-expanded') === 'false',
      };
    })()`);
    assert.equal(openMenuCheck.expanded, 'true');
    assert.equal(openMenuCheck.hidden, false);
    assert.ok(openMenuCheck.focusableCount >= 5);
    assert.equal(openMenuCheck.closedAfterEsc, true, 'Pressing Escape must close mobile menu');

    // =========================================================================
    // 4. ABOUT (/about), PROJECTS (/projects & /projects/1), NOTES (/notes), CONTACT (/contact)
    // =========================================================================
    await cdp.setViewport(1440, 900, false);

    // About page: Areas of focus + Skills subtitle + Experience & Education
    await cdp.goto(`${server.baseUrl}/about`);
    const aboutCheck = await cdp.evaluate(`(() => {
      const skillsSec = document.getElementById('skills');
      const expSec = document.getElementById('experience');
      return {
        hasAreasOfFocusInSkills: Boolean(skillsSec && skillsSec.innerText.includes('Areas of focus')),
        hasSkillsSubtitle: Boolean(skillsSec && skillsSec.innerText.includes('languages, frameworks')),
        hasEducationInExp: Boolean(expSec && expSec.innerText.includes('Education')),
        hasPtInkaInExp: Boolean(expSec && expSec.innerText.includes('PT. Industri Kereta Api')),
      };
    })()`);
    assert.equal(aboutCheck.hasAreasOfFocusInSkills, true, 'Areas of focus must live in /about#skills');
    assert.equal(aboutCheck.hasSkillsSubtitle, true, 'Skills subtitle must render in /about#skills');
    assert.equal(aboutCheck.hasEducationInExp, true, 'Education must render in /about#experience');
    assert.equal(aboutCheck.hasPtInkaInExp, true, 'PT INKA experience must render in /about#experience');

    // Projects listing & Case Study CTA verification
    await cdp.goto(`${server.baseUrl}/projects`);
    const projectsHeading = await cdp.evaluate(`document.querySelector('h1')?.innerText || ''`);
    assert.ok(projectsHeading.includes('All projects'), `Expected 'All projects' heading, got: ${projectsHeading}`);

    // Generic https://play.google.com link on project 1 must be hidden
    await cdp.goto(`${server.baseUrl}/projects/1`);
    const genericCtaCount = await cdp.evaluate(
      `document.querySelectorAll('a[href="https://play.google.com"], a[href="https://play.google.com/"]').length`
    );
    assert.equal(genericCtaCount, 0, 'Unverified generic play.google.com CTA must be hidden');

    // Update project 1 link to specific GitHub URL -> must render "View source"
    const proj1 = allProjects.find((p) => p.id === 1);
    await fetch(`${server.baseUrl}/api/projects/1`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ title: proj1.title, link: 'https://github.com/ghozyalfalah/foodlab' }),
    });
    await cdp.goto(`${server.baseUrl}/projects/1`);
    const githubCtaText = await cdp.evaluate(
      `document.querySelector('a[href="https://github.com/ghozyalfalah/foodlab"]')?.innerText.trim() || ''`
    );
    assert.equal(githubCtaText, 'View source');

    // Update project 1 link to specific Google Play app URL -> must render "View on Google Play"
    await fetch(`${server.baseUrl}/api/projects/1`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        title: proj1.title,
        link: 'https://play.google.com/store/apps/details?id=com.pens.foodlab',
      }),
    });
    await cdp.goto(`${server.baseUrl}/projects/1`);
    const playCtaText = await cdp.evaluate(
      `document.querySelector('a[href*="play.google.com/store/apps/details"]')?.innerText.trim() || ''`
    );
    assert.equal(playCtaText, 'View on Google Play');

    // Contact page: associated labels, skip link, honest submission feedback
    await cdp.goto(`${server.baseUrl}/contact`);
    const contactA11y = await cdp.evaluate(`(() => {
      const skip = document.querySelector('a.pf-skip-link');
      const form = document.querySelector('form');
      const controls = Array.from(form.querySelectorAll('input, select, textarea'));
      const allLabeled = controls.every(c => c.id && Boolean(form.querySelector('label[for="' + c.id + '"]')));
      return { hasSkipLink: Boolean(skip && skip.getAttribute('href') === '#main-content'), allLabeled };
    })()`);
    assert.equal(contactA11y.hasSkipLink, true, 'Skip link must target #main-content');
    assert.equal(contactA11y.allLabeled, true, 'Every contact form control must have an associated <label for>');

    // Submit contact form and verify honest received status announcement
    await cdp.evaluate(`(() => {
      const setVal = (id, val) => {
        const el = document.getElementById(id);
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      setVal('contact-name', 'Browser Tester');
      setVal('contact-email', 'browser@example.test');
      setVal('contact-message', 'Checking accessible form submission.');
      document.querySelector('form button[type="submit"]').click();
    })()`);

    let statusText = '';
    const formDeadline = Date.now() + 8000;
    while (Date.now() < formDeadline) {
      statusText = await cdp.evaluate(`document.querySelector('[role="status"]')?.innerText || ''`);
      if (statusText.includes('Message received')) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    assert.ok(statusText.includes('Your message has been received.'), `Expected honest confirmation, got: ${statusText}`);
    assert.ok(!statusText.toLowerCase().includes('shortly') && !statusText.toLowerCase().includes('24h'));

    // =========================================================================
    // 5. REDUCED MOTION: decorative overlay disabled, reveals visible, typewriter still runs
    // =========================================================================
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await cdp.goto(`${server.baseUrl}/`);
    const reducedCheck = await cdp.evaluate(`(() => {
      const sel = document.querySelector('.pf-sel');
      const selDisplay = sel ? getComputedStyle(sel).display : 'none';
      const firstReveal = document.querySelector('.pf-reveal');
      const revealOpacity = firstReveal ? getComputedStyle(firstReveal).opacity : '1';
      return { selDisplay, revealOpacity };
    })()`);
    assert.equal(reducedCheck.selDisplay, 'none', 'Decorative selection overlay must hide under reduced motion');
    assert.equal(reducedCheck.revealOpacity, '1', 'Scroll reveals must be immediately visible under reduced motion');

    // Hero typewriter MUST still rotate under reduced motion (C1 requirement)
    let rotatedUnderReduced = false;
    const rmDeadline = Date.now() + 7000;
    while (Date.now() < rmDeadline) {
      await new Promise((r) => setTimeout(r, 300));
      const h1Text = await cdp.evaluate(`document.querySelector('h1')?.innerText || ''`);
      if (h1Text.includes('Frontend')) {
        rotatedUnderReduced = true;
        break;
      }
    }
    assert.equal(rotatedUnderReduced, true, 'Hero typewriter must remain unaffected by prefers-reduced-motion');
  } finally {
    if (browser) await browser.close();
    if (server) await server.stop();
    removeDirSafe(tmpDir);
  }
});
