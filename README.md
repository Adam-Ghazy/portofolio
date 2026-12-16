# portfolio-next

A developer portfolio website with a built-in admin CMS. Built on Next.js 16 App Router with SQLite (WAL mode), JWT authentication, server-side rendering of live database content, and full content management via `/admin`.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2.9 (App Router) |
| UI | React 19 + Tailwind CSS 4 |
| Database | SQLite via `better-sqlite3` (with `node:sqlite` fallback, WAL mode) |
| Auth | JWT (`jsonwebtoken` / `jose`) + `bcryptjs` |
| Image Processing | Sharp (WebP conversion, raster-only validation) |
| Language | TypeScript |

---

## Fresh Install & Configuration

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
```

Set the required environment variables in `.env.local`:

```env
# Required: 32+ character random secret (never use placeholders)
JWT_SECRET=<generate with: openssl rand -base64 32>

# Public portfolio origin used for canonical URLs and Open Graph metadata
NEXT_PUBLIC_SITE_URL=https://portfolio.mtex.my.id

# Optional persistent storage paths
DB_PATH=./data/portfolio.db
UPLOAD_DIR=./public/uploads

# Optional: set to true ONLY behind a trusted reverse proxy that sanitizes X-Forwarded-For
TRUST_PROXY_HEADERS=false
```

### Explicit Admin Provisioning

There is **no hardcoded default admin password**. Provision an admin account explicitly before signing into `/admin`:

```bash
# Provision initial admin user (honors DB_PATH; password must be >= 12 characters)
ADMIN_USERNAME=admin ADMIN_PASSWORD='<strong-12+-char-password>' npm run admin:provision

# Rotate an existing admin password explicitly
ADMIN_USERNAME=admin ADMIN_PASSWORD='<new-strong-password>' npm run admin:provision -- --reset-password
```

Alternatively, for first-boot container/fresh-install automation, if `admin_users` is empty and both `ADMIN_USERNAME` and a strong `ADMIN_PASSWORD` (>= 12 chars) are present in the environment, the app provisions that account once without modifying any existing accounts.

Start the app:

```bash
npm run dev
```

- Public site: `http://localhost:3000`
- Admin CMS: `http://localhost:3000/admin`

---

## Persistent Volumes (`DB_PATH` & `UPLOAD_DIR`)

Both runtime paths are read dynamically from the environment:

- `DB_PATH`: SQLite file path (default `./data/portfolio.db`). Its parent directory is created automatically. SQLite runs in WAL mode (`-wal` and `-shm` sidecar files live beside the `.db` file on the same persistent volume).
- `UPLOAD_DIR`: Directory where `/api/upload` writes processed assets and where `/uploads/:filename` serves them (default `./public/uploads`).

When deploying with Docker or a VPS, mount persistent volumes for both the database directory and the upload directory so redeploys never lose data or uploaded media.

---

## Consistent Backup & Restore (SQLite WAL + Uploads)

Because SQLite runs in **WAL mode**, copying only the `.db` file while the app is running can produce an incomplete or corrupt snapshot. Always use SQLite's online backup API (`sqlite3 .backup` or `VACUUM INTO`).

### Backup

```bash
# 1. Create a consistent SQLite snapshot (WAL-safe)
sqlite3 "${DB_PATH:-./data/portfolio.db}" ".backup '/backups/portfolio-$(date +%F).db'"

# 2. Verify backup integrity
sqlite3 "/backups/portfolio-$(date +%F).db" "PRAGMA integrity_check; PRAGMA foreign_key_check;"

# 3. Archive uploaded media assets
tar -czf "/backups/uploads-$(date +%F).tar.gz" -C "${UPLOAD_DIR:-./public/uploads}" .
```

### Restore

```bash
# 1. Stop the Next.js server process first
# 2. Remove stale WAL/SHM sidecars beside the target DB path
rm -f "${DB_PATH:-./data/portfolio.db}-wal" "${DB_PATH:-./data/portfolio.db}-shm"

# 3. Copy the verified backup into place
cp /backups/portfolio-YYYY-MM-DD.db "${DB_PATH:-./data/portfolio.db}"

# 4. Restore uploaded media assets
mkdir -p "${UPLOAD_DIR:-./public/uploads}"
tar -xzf /backups/uploads-YYYY-MM-DD.tar.gz -C "${UPLOAD_DIR:-./public/uploads}"

# 5. Restart the server
```

---

## Scripts

```bash
npm run dev              # Start dev server on port 3000
npm run build            # Production build
npm run start            # Start production server
npm run lint             # Run ESLint
npm run typecheck        # Run TypeScript check (tsc --noEmit)
npm run admin:provision  # Provision or rotate admin credentials
```

---

## Security & Media Rules

- **Auth:** `JWT_SECRET` (32+ chars, non-placeholder) is mandatory and shared across signer (`POST /api/auth`) and verifiers (`src/lib/auth.ts`, `src/proxy.ts`). Login attempts are rate-limited (`429` + `Retry-After`).
- **Drafts & Caching:** Unpublished projects, notes, and other inactive records are hidden from public pages and direct API queries (`404`). Authenticated admin responses always send `Cache-Control: private, no-store`.
- **Contact Form:** Validates payloads before consuming quota; enforces separate per-client (trusted ingress only) and global rate limits.
- **Uploads:** Accepts `JPG, PNG, WEBP, GIF, MP4, WEBM, MOV` with magic-byte validation. SVG and MKV uploads are rejected, and raw `.svg` / `.mkv` files are never served from the app origin.

---

## License

MIT — see [LICENSE](./LICENSE) for details.
