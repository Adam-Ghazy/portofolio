#!/usr/bin/env node
/**
 * Explicit admin account provisioning script.
 *
 * Usage:
 *   ADMIN_USERNAME=admin ADMIN_PASSWORD='<12+ char strong password>' node scripts/provision-admin.mjs
 *   ADMIN_USERNAME=admin ADMIN_PASSWORD='<new password>' node scripts/provision-admin.mjs --reset-password
 *
 * Honors DB_PATH (defaults to ./data/portfolio.db).
 * Never logs credentials and never overwrites an existing account unless --reset-password is passed.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const bcrypt = require('bcryptjs');

const DISALLOWED = new Set([
  'admin123',
  'password',
  '123456',
  '12345678',
  'admin',
  'changeme',
]);

const resetPassword = process.argv.includes('--reset-password');
const username = (process.env.ADMIN_USERNAME || '').trim();
const password = process.env.ADMIN_PASSWORD || '';

if (!username) {
  console.error('Error: ADMIN_USERNAME environment variable is required.');
  process.exit(1);
}

if (password.length < 12) {
  console.error('Error: ADMIN_PASSWORD must be at least 12 characters.');
  process.exit(1);
}

if (DISALLOWED.has(password.toLowerCase())) {
  console.error('Error: ADMIN_PASSWORD uses a disallowed weak/default password.');
  process.exit(1);
}

const configuredDb = (process.env.DB_PATH || '').trim();
const dbPath = configuredDb
  ? path.isAbsolute(configuredDb)
    ? configuredDb
    : path.resolve(process.cwd(), configuredDb)
  : path.join(process.cwd(), 'data', 'portfolio.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

let rawDb;
let isNodeSqlite = false;
try {
  const BetterSqlite3 = require('better-sqlite3');
  rawDb = new BetterSqlite3(dbPath);
} catch {
  const sqlite = require('node:sqlite');
  rawDb = new sqlite.DatabaseSync(dbPath);
  isNodeSqlite = true;
}

try {
  if (isNodeSqlite) {
    rawDb.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  } else {
    rawDb.pragma('journal_mode = WAL');
    rawDb.pragma('foreign_keys = ON');
  }

  rawDb.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const existing = rawDb
    .prepare('SELECT id, username FROM admin_users WHERE username = ?')
    .get(username);

  const hash = bcrypt.hashSync(password, 12);

  if (existing) {
    if (!resetPassword) {
      console.log(`Admin account "${username}" already exists. No changes made (pass --reset-password to rotate password).`);
      process.exit(0);
    }
    rawDb
      .prepare('UPDATE admin_users SET password_hash = ? WHERE username = ?')
      .run(hash, username);
    console.log(`Password updated for existing admin account "${username}".`);
  } else {
    rawDb
      .prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)')
      .run(username, hash);
    console.log(`Provisioned admin account "${username}" in ${dbPath}.`);
  }
} finally {
  rawDb.close();
}
