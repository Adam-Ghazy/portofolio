import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const REPO_ROOT = process.cwd();
export const TEST_JWT_SECRET = 'test-suite-jwt-secret-key-0123456789-abcdef-xyz';
export const TEST_ADMIN_USER = 'testadmin';
export const TEST_ADMIN_PASS = 'StrongTestPass!2026';

export function makeTempDir(prefix = 'portfolio-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function removeDirSafe(dirPath) {
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
  } catch {
    // ignore cleanup races on Windows
  }
}

export async function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

export function provisionAdmin(dbPath, username = TEST_ADMIN_USER, password = TEST_ADMIN_PASS, extraArgs = []) {
  execFileSync(
    process.execPath,
    [path.join(REPO_ROOT, 'scripts', 'provision-admin.mjs'), ...extraArgs],
    {
      cwd: REPO_ROOT,
      env: {
        ...process.env,
        DB_PATH: dbPath,
        ADMIN_USERNAME: username,
        ADMIN_PASSWORD: password,
      },
      stdio: 'pipe',
    }
  );
}

export function openSqlite(dbPath) {
  return new DatabaseSync(dbPath);
}

export async function startNextServer({
  dbPath,
  uploadDir,
  jwtSecret = TEST_JWT_SECRET,
  siteUrl = 'https://portfolio.example.test',
  extraEnv = {},
}) {
  const port = await getFreePort();
  const nextBin = path.join(REPO_ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');

  const env = {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(port),
    HOSTNAME: '127.0.0.1',
    DB_PATH: dbPath,
    UPLOAD_DIR: uploadDir,
    SITE_URL: siteUrl,
    NEXT_PUBLIC_SITE_URL: siteUrl,
    ...extraEnv,
  };
  if (jwtSecret === null) {
    delete env.JWT_SECRET;
  } else {
    env.JWT_SECRET = jwtSecret;
  }

  const child = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: REPO_ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let logs = '';
  child.stdout.on('data', (chunk) => {
    logs += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    logs += chunk.toString();
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 30_000;
  let ready = false;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Next server exited early (${child.exitCode}):\n${logs}`);
    }
    try {
      const res = await fetch(`${baseUrl}/api/settings`);
      if (res.status > 0) {
        ready = true;
        break;
      }
    } catch {
      // retry until listening
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  if (!ready) {
    stopProcess(child);
    throw new Error(`Timed out waiting for Next server on ${baseUrl}:\n${logs}`);
  }

  return {
    baseUrl,
    port,
    getLogs: () => logs,
    stop: async () => {
      stopProcess(child);
      await new Promise((r) => setTimeout(r, 300));
    },
  };
}

function stopProcess(child) {
  if (!child || child.exitCode !== null) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    try {
      child.kill('SIGKILL');
    } catch {
      // ignore
    }
  }
}

export async function loginAdmin(baseUrl, username = TEST_ADMIN_USER, password = TEST_ADMIN_PASS, headers = {}) {
  const res = await fetch(`${baseUrl}/api/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ username, password }),
  });
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/admin_token=([^;]+)/);
  return {
    res,
    cookie: match ? `admin_token=${match[1]}` : '',
    body: await res.json().catch(() => ({})),
  };
}
