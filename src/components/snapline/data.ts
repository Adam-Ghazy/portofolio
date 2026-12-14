export type SnaplinePage =
  | "home"
  | "work"
  | "case-study"
  | "about"
  | "journal"
  | "note"
  | "contact"
  | "404";

export interface ProjectMediaItem {
  id?: number | string;
  url: string;
  media_type: "image" | "video" | string;
  caption?: string;
  sort_order?: number;
}

export interface ProjectItem {
  id: string;
  num: string;
  title: string;
  repoName: string;
  category: string;
  year: string;
  stack: string[];
  summary: string;
  role: string;
  architecture: string;
  impact: string;
  tagline: string;
  visualType: "pulsepay" | "trackflow" | "devkit" | "gatekeeper" | "fieldops" | "metricpulse";
  imageUrl?: string;
  media?: ProjectMediaItem[];
  link?: string;
  overview: string;
  challenge: string;
  approach: string;
  result: string;
  codeSnippet?: {
    filename: string;
    language: string;
    code: string;
  };
  metrics: { value: string; label: string }[];
  quote?: { text: string; author: string; role: string };
}

export interface ServiceItem {
  id: string;
  layerName: string;
  title: string;
  description: string;
  timeline: string;
  tags?: string[];
  visualTheme: "mobile" | "frontend" | "backend" | "performance";
}

export interface ProcessStep {
  id?: string;
  num: string;
  phase: string;
  triggerLabel: string;
  title: string;
  description: string;
  align: "left" | "right";
  visualTheme: "architecture" | "build" | "qa" | "deploy";
}

export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  excerpt: string;
  content: string;
  imageUrl?: string;
  featured?: boolean;
  visualTheme: "offline" | "lcp" | "laravel" | "motion" | "migrations";
}

export interface FaqItem {
  id?: string;
  q: string;
  a: string;
}

export const DEV_ROLES_CYCLE = [
  "Full-Stack Developer",
  "Flutter Engineer",
  "Frontend Architect",
  "REST API Builder",
];

export const CORE_STACK = [
  "Flutter",
  "Next.js",
  "TypeScript",
  "React",
  "Laravel",
  "PostgreSQL",
  "REST APIs",
];

export const PROJECTS: ProjectItem[] = [
  {
    id: "pulsepay",
    num: "01",
    title: "PulsePay POS",
    repoName: "pulsepay-mobile",
    category: "Mobile",
    year: "2026",
    stack: ["Flutter", "Dart", "Laravel", "SQLite"],
    summary: "Offline-first merchant point-of-sale & instant QRIS settlement app.",
    role: "Lead Mobile & Backend Dev",
    architecture: "Clean Arch + Sync Queue",
    impact: "99.94% crash-free",
    tagline:
      "Resilient retail checkout built in Flutter with deterministic local queues and idempotent Laravel payment webhooks.",
    visualType: "pulsepay",
    overview:
      "PulsePay powers daily counter transactions for multi-outlet retail merchants across East Java, staying 100% operational even when store Wi-Fi drops during peak hours.",
    challenge:
      "Unstable cellular connections caused duplicate payment charges and lost cart states whenever cashiers lost signal mid-checkout.",
    approach:
      "Implemented an append-only local SQLite transaction outbox in Flutter paired with idempotency keys on Laravel REST endpoints and background exponential-backoff reconciliation.",
    result:
      "Eliminated double-charge incidents completely while cutting average cashier checkout latency from 8.4s down to 1.9s.",
    codeSnippet: {
      filename: "lib/sync/outbox_worker.dart",
      language: "dart",
      code: `Future<void> flushOutbox() async {
  final pending = await db.getPendingTx(limit: 20);
  for (final tx in pending) {
    final res = await api.post('/v1/settlements',
      headers: {'Idempotency-Key': tx.uuid},
      body: tx.toJson(),
    );
    if (res.statusCode == 200) await db.markSynced(tx.uuid);
  }
}`,
    },
    metrics: [
      { value: "1.9s", label: "avg checkout completion" },
      { value: "99.94%", label: "crash-free mobile sessions" },
      { value: "0", label: "duplicate charge incidents" },
    ],
    quote: {
      text: "Even when the mall internet goes down on weekends, our cashiers never miss a single order.",
      author: "Dimas Pratama",
      role: "Operations Lead, Kopi Nusantara",
    },
  },
  {
    id: "trackflow",
    num: "02",
    title: "TrackFlow Ops",
    repoName: "trackflow-web",
    category: "Full-Stack",
    year: "2025",
    stack: ["Next.js", "TypeScript", "Laravel", "PostgreSQL"],
    summary: "Real-time warehouse inventory & courier dispatch telemetry platform.",
    role: "Full-Stack Developer",
    architecture: "Next.js App Router + REST",
    impact: "42ms p95 API latency",
    tagline:
      "High-density operational dashboard with live shipment filtering, role-based access, and sub-50ms indexed queries.",
    visualType: "trackflow",
    overview:
      "TrackFlow replaces fragile Excel dispatch sheets with a unified web control room tracking 18,000+ monthly SKUs and active delivery drivers.",
    challenge:
      "Legacy PHP views took over 4 seconds to load inventory tables and crashed whenever multiple warehouse admins filtered simultaneously.",
    approach:
      "Migrated to Next.js + TypeScript with cursor-based pagination, composite PostgreSQL indexes, optimistic UI updates, and debounced keyboard-first search.",
    result:
      "Table render and query times dropped below 50ms, saving operations staff 9+ hours every week on daily stock reconciliation.",
    codeSnippet: {
      filename: "src/app/api/shipments/route.ts",
      language: "ts",
      code: `export async function GET(req: Request) {
  const { cursor, status } = parseFilters(req.url);
  const rows = await db.shipments.findMany({
    take: 50,
    where: status ? { status } : undefined,
    cursor: cursor ? { id: cursor } : undefined,
    orderBy: { updatedAt: "desc" },
  });
  return Response.json({ rows, nextCursor: rows.at(-1)?.id });
}`,
    },
    metrics: [
      { value: "42ms", label: "p95 search API response" },
      { value: "18k+", label: "tracked SKUs per month" },
      { value: "-74%", label: "reconciliation time saved" },
    ],
    quote: {
      text: "Fast, keyboard-friendly, and rock solid. Our dispatch team stopped using spreadsheets in week one.",
      author: "Rina Kusuma",
      role: "Logistics Manager, TrackFlow",
    },
  },
  {
    id: "devkit",
    num: "03",
    title: "DevKit UI",
    repoName: "devkit-primitives",
    category: "Frontend",
    year: "2025",
    stack: ["React 19", "TypeScript", "Tailwind v4", "Radix"],
    summary: "Accessible headless component primitives & semantic CSS token system.",
    role: "Frontend Architect",
    architecture: "Monorepo + CSS Tokens",
    impact: "100 Lighthouse a11y",
    tagline:
      "48 composable, keyboard-accessible React primitives engineered for zero layout shift and minimal bundle cost.",
    visualType: "devkit",
    overview:
      "An internal UI foundation powering client dashboards, admin CMS tools, and marketing sites with strict TypeScript ergonomics.",
    challenge:
      "Repeating modal focus traps, command palettes, and form validation across client projects slowed delivery and created accessibility bugs.",
    approach:
      "Built composable Radix-backed primitives with Tailwind v4 CSS variables, strict focus management, and automated visual regression checks.",
    result:
      "Cut new dashboard scaffolding time by half while hitting 100/100 Lighthouse Accessibility across all production deploys.",
    codeSnippet: {
      filename: "packages/ui/src/command-bar.tsx",
      language: "tsx",
      code: `export function useShortcut(key: string, action: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      if (e.key.toLowerCase() === key) action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key, action]);
}`,
    },
    metrics: [
      { value: "48", label: "typed UI components" },
      { value: "100", label: "Lighthouse accessibility score" },
      { value: "11kB", label: "gzipped core runtime" },
    ],
    quote: {
      text: "Shipping a new admin screen now takes hours instead of days, and the UX stays crisp.",
      author: "Fajar Hidayat",
      role: "Frontend Lead, KaryaLab",
    },
  },
  {
    id: "gatekeeper",
    num: "04",
    title: "Gatekeeper API",
    repoName: "gatekeeper-core",
    category: "Backend / API",
    year: "2025",
    stack: ["Laravel", "Redis", "JWT", "Docker"],
    summary: "Multi-tenant authentication, RBAC permissions & webhook delivery engine.",
    role: "Backend Engineer",
    architecture: "Queue Workers + Redis",
    impact: "12k req/min burst",
    tagline:
      "Hardened REST infrastructure with signed webhooks, token rotation, sliding-window rate limits, and audit logs.",
    visualType: "gatekeeper",
    overview:
      "Centralized auth and event delivery service serving three web apps and two Flutter mobile clients from one clean API boundary.",
    challenge:
      "Third-party webhook spikes previously blocked synchronous PHP workers and caused intermittent 502 errors during billing runs.",
    approach:
      "Decoupled outbound webhooks into Redis-backed retry queues with HMAC-SHA256 signatures, circuit breakers, and structured JSON logging.",
    result:
      "Absorbed 12k requests/minute during promo bursts with zero dropped webhook events and full delivery traceability.",
    codeSnippet: {
      filename: "app/Jobs/DispatchWebhookJob.php",
      language: "php",
      code: `public function handle(): void
{
    $sig = hash_hmac('sha256', $this->payload, $this->secret);
    Http::timeout(5)
        ->withHeaders(['X-Signature-256' => $sig])
        ->post($this->endpoint, json_decode($this->payload, true))
        ->throw();
}`,
    },
    metrics: [
      { value: "12k", label: "peak requests / minute" },
      { value: "99.98%", label: "webhook delivery rate" },
      { value: "100%", label: "audit trail coverage" },
    ],
    quote: {
      text: "Cleanest Laravel codebase I have reviewed, and every edge case has a test behind it.",
      author: "Budi Santoso",
      role: "Principal Engineer, FinCore",
    },
  },
  {
    id: "fieldops",
    num: "05",
    title: "FieldOps Mobile",
    repoName: "fieldops-flutter",
    category: "Mobile",
    year: "2024",
    stack: ["Flutter", "Riverpod", "REST API", "SQLite"],
    summary: "GPS-verified site inspection & photo checklist app for field technicians.",
    role: "Mobile Developer",
    architecture: "Offline-First + Compression",
    impact: "3.2× faster reporting",
    tagline:
      "Built for bright outdoor screens, spotty rural 3G networks, and instant compressed photo uploads.",
    visualType: "fieldops",
    overview:
      "Replaced paper checklists for 140+ field engineers inspecting telecom towers across East Java and Bali.",
    challenge:
      "Raw 8MB smartphone photos failed to upload over rural 3G, forcing technicians to manually send photos over WhatsApp at night.",
    approach:
      "Added on-device WebP compression isolates, chunked resumable uploads, and automatic GPS EXIF stamping in Flutter.",
    result:
      "Cut payload bandwidth by 84% and brought same-day report completion up to 96%.",
    codeSnippet: {
      filename: "lib/media/image_pipeline.dart",
      language: "dart",
      code: `final compressed = await FlutterImageCompress.compressWithFile(
  rawFile.path,
  minWidth: 1440,
  quality: 78,
  format: CompressFormat.webp,
);
await uploadQueue.enqueue(assetBytes: compressed, gps: coords);`,
    },
    metrics: [
      { value: "-84%", label: "mobile upload bandwidth" },
      { value: "3.2×", label: "faster site reporting" },
      { value: "96%", label: "same-day report completion" },
    ],
    quote: {
      text: "Technicians finish their reports on-site before getting back into the truck.",
      author: "Hendra Wijaya",
      role: "Field Ops Director",
    },
  },
  {
    id: "metricpulse",
    num: "06",
    title: "MetricPulse",
    repoName: "metricpulse-status",
    category: "Full-Stack",
    year: "2024",
    stack: ["Next.js", "TypeScript", "SQLite", "WebSockets"],
    summary: "Lightweight uptime monitoring, latency percentiles & incident status pages.",
    role: "Solo Creator & Engineer",
    architecture: "Edge Probes + Live SSE",
    impact: "<250ms alert dispatch",
    tagline:
      "Self-hostable observability tool with clean incident timelines, SSL checks, and instant Telegram/Slack alerts.",
    visualType: "metricpulse",
    overview:
      "Built as a fast, zero-bloat status & latency monitor for indie SaaS teams tired of paying enterprise observability bills.",
    challenge:
      "Keep continuous 30-second health checks lightweight enough to run comfortably on a single $6 VPS.",
    approach:
      "Used WAL-mode SQLite time-series rollups, concurrent worker pools, and Server-Sent Events to stream live status pills to the browser.",
    result:
      "Monitors 240+ endpoints with under 90MB RAM usage and sub-second alert notifications.",
    codeSnippet: {
      filename: "src/lib/probe-runner.ts",
      language: "ts",
      code: `const t0 = performance.now();
const res = await fetch(target.url, { signal: AbortSignal.timeout(4000) });
const latencyMs = Math.round(performance.now() - t0);
await recordHeartbeat({ id: target.id, ok: res.ok, latencyMs });`,
    },
    metrics: [
      { value: "<90MB", label: "total server memory" },
      { value: "240+", label: "monitored endpoints" },
      { value: "220ms", label: "median alert dispatch" },
    ],
    quote: {
      text: "Finally an uptime dashboard that loads instantaneously and looks sharp on client TVs.",
      author: "Nadia Putri",
      role: "CTO, CloudNusa",
    },
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: "mobile",
    layerName: "# Service / Mobile App Dev",
    title: "Mobile App Dev",
    description:
      "Cross-platform Flutter apps engineered for 60fps transitions, offline-first sync, and rock-solid state management.",
    timeline: "Sprint: 3-5 weeks",
    tags: ["Flutter", "Dart", "SQLite"],
    visualTheme: "mobile",
  },
  {
    id: "frontend",
    layerName: "# Service / Frontend Architecture",
    title: "Frontend Architecture",
    description:
      "Type-safe Next.js & React applications with responsive precision, tactile micro-interactions, and clean component systems.",
    timeline: "Sprint: 2-4 weeks",
    tags: ["Next.js", "TypeScript", "Tailwind"],
    visualTheme: "frontend",
  },
  {
    id: "backend",
    layerName: "# Service / Backend & REST APIs",
    title: "Backend & REST APIs",
    description:
      "Maintainable Laravel APIs, clean relational schemas, authentication flows, background queues, and payment integrations.",
    timeline: "Sprint: 2-4 weeks",
    tags: ["Laravel", "PostgreSQL", "Redis"],
    visualTheme: "backend",
  },
  {
    id: "performance",
    layerName: "# Service / Performance & Refactor",
    title: "Performance & Refactor",
    description:
      "Profiling slow queries, trimming bundle sizes, untangling legacy state, and setting up automated CI checks.",
    timeline: "Sprint: 1-2 weeks",
    tags: ["Core Web Vitals", "SQL", "CI/CD"],
    visualTheme: "performance",
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    num: "01",
    phase: "ARCHITECTURE",
    triggerLabel: "rfc approved",
    title: "Scope data models, APIs & edge cases",
    description:
      "Before writing features, I map relational schemas, API contracts, auth boundaries, and failure states so nothing surprises us mid-sprint.",
    align: "left",
    visualTheme: "architecture",
  },
  {
    num: "02",
    phase: "BUILD",
    triggerLabel: "git push",
    title: "Ship clean, type-safe vertical slices",
    description:
      "Frontend, mobile screens, and REST endpoints move forward together in small reviewable PRs you can test live every few days.",
    align: "right",
    visualTheme: "build",
  },
  {
    num: "03",
    phase: "TEST & QA",
    triggerLabel: "ci passed",
    title: "Profile latency, offline flows & real devices",
    description:
      "Automated typechecks, API integration tests, slow-network throttling, and frame-rate profiling on real Android & desktop hardware.",
    align: "left",
    visualTheme: "qa",
  },
  {
    num: "04",
    phase: "DEPLOY",
    triggerLabel: "prod release",
    title: "Zero-downtime launch & crisp handoff docs",
    description:
      "Production rollout with environment checklists, error monitoring, and concise READMEs so any engineer can jump in confidently.",
    align: "right",
    visualTheme: "deploy",
  },
];

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    id: "offline-sync",
    slug: "offline-sync",
    title: "Designing offline-first sync in Flutter without losing state",
    category: "Mobile",
    date: "Feb 14, 2026",
    readTime: "6 min read",
    excerpt:
      "How an append-only SQLite outbox + idempotency keys eliminates duplicate charges when mobile networks flake out.",
    content:
      "Mobile networks drop right in the middle of checkout more often than most teams expect. Treating local storage as the primary write target keeps the UI responsive and prevents lost user actions.\n\nEvery mutating action writes an immutable row into a local SQLite outbox table with a client-generated UUID. A background worker drains pending rows in order and attaches that UUID as an Idempotency-Key header so retries never create duplicate records on the backend.\n\nOnce the API confirms persistence, the row is marked synced and reconciled into the read cache. Even if the device reboots mid-request, state stays deterministic.",
    featured: true,
    visualTheme: "offline",
  },
  {
    id: "nextjs-lcp",
    slug: "nextjs-lcp",
    title: "Cutting Next.js LCP by 60% with disciplined rendering",
    category: "Frontend",
    date: "Jan 29, 2026",
    readTime: "5 min read",
    excerpt:
      "Keeping client bundles lean, streaming server components thoughtfully, and avoiding hidden hydration waterfalls.",
    content:
      "Slow Largest Contentful Paint rarely comes from one dramatic mistake. It usually builds up from shipping heavy client wrappers around static sections, blocking above-the-fold data fetches, and loading unoptimized media.\n\nMoving data fetching into Server Components and isolating interactive islands shrinks the initial JavaScript payload dramatically. Combined with explicit aspect ratios and preloaded hero assets, first paint arrives predictably even on mid-range mobile devices.",
    visualTheme: "lcp",
  },
  {
    id: "laravel-api",
    slug: "laravel-api",
    title: "Pragmatic Laravel API design: queues, idempotency & clean errors",
    category: "Backend",
    date: "Jan 11, 2026",
    readTime: "7 min read",
    excerpt:
      "Small architectural habits in Laravel that keep APIs predictable for mobile and web clients months after launch.",
    content:
      "A great API feels boring to integrate against. Consistent JSON error envelopes, clear HTTP status codes, and typed request validation eliminate guesswork for frontend and mobile engineers.\n\nAny work that talks to a third-party service, such as webhooks, emails, or billing sync, belongs on a Redis queue with explicit timeouts and bounded retries. That keeps request latency flat during traffic spikes.",
    visualTheme: "laravel",
  },
  {
    id: "motion-for-devs",
    slug: "motion-for-devs",
    title: "Why frontend engineers should care about spring physics & lerp",
    category: "Frontend",
    date: "Dec 19, 2025",
    readTime: "4 min read",
    excerpt:
      "Using requestAnimationFrame, pointer capture, and two intentional cubic-bezier curves to make web apps feel native.",
    content:
      "Tactile motion communicates spatial hierarchy without adding visual clutter. When an overlay tracks a pointer using damped linear interpolation or a card settles with a subtle spring overshoot, interfaces feel grounded rather than abrupt.\n\nKeeping animations on compositor-friendly transform and opacity properties guarantees 60fps transitions while honoring prefers-reduced-motion for accessibility.",
    visualTheme: "motion",
  },
  {
    id: "sqlite-wal",
    slug: "sqlite-wal",
    title: "Zero-downtime schema migrations for lean engineering teams",
    category: "DevOps",
    date: "Nov 28, 2025",
    readTime: "5 min read",
    excerpt:
      "Expand-and-contract patterns that let you evolve production tables safely without locking active users out.",
    content:
      "Schema changes break production when application code and database columns shift at different moments during a rolling deploy. The expand-and-contract pattern separates additive changes from destructive cleanup.\n\nFirst add nullable columns and dual-write from the application, then backfill historical rows in small batches, switch reads over, and remove legacy columns in a follow-up release once all traffic has moved.",
    visualTheme: "migrations",
  },
];

export const EXPERIENCE_ITEMS = [
  {
    period: "2025 - NOW",
    role: "Full-Stack & Mobile Developer",
    company: "Independent & Contract Engineering",
    detail:
      "Building production Flutter mobile apps, Next.js + TypeScript web platforms, and Laravel REST backends for startups and SMEs.",
  },
  {
    period: "2024 - 2025",
    role: "Junior Mobile & Web Developer",
    company: "Production Software Delivery",
    detail:
      "Delivered end-to-end POS, inventory, and internal workflow apps, owning database design, API integration, and UI polish.",
  },
  {
    period: "2021 - 2024",
    role: "Informatics / Software Engineering",
    company: "Politeknik Elektronika Negeri Surabaya (PENS)",
    detail:
      "Grounded in algorithms, mobile engineering, distributed APIs, and software architecture through hands-on team projects.",
  },
];

export const TOOLKIT_ITEMS = [
  {
    badge: "FL",
    name: "Flutter & Dart",
    note: "Cross-platform Android/iOS apps, Riverpod/BLoC, offline SQLite sync & 60fps UI.",
  },
  {
    badge: "NX",
    name: "Next.js & React",
    note: "App Router, Server Components, TypeScript, Tailwind CSS v4 & accessible primitives.",
  },
  {
    badge: "LV",
    name: "Laravel & PHP",
    note: "REST APIs, Sanctum/JWT auth, Redis queues, webhooks & clean service layers.",
  },
  {
    badge: "DB",
    name: "PostgreSQL & SQLite",
    note: "Relational modeling, composite indexing, query tuning & safe migrations.",
  },
  {
    badge: "TS",
    name: "TypeScript & Node",
    note: "End-to-end strict typing, Zod validation, API routes & tooling scripts.",
  },
  {
    badge: "CI",
    name: "Git, Docker & Linux",
    note: "Reproducible builds, reverse proxies, automated checks & clean deployments.",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: "What stack do you specialize in for production projects?",
    a: "My daily production stack is Flutter & Dart for mobile, Next.js / React / TypeScript for web frontends, and Laravel / Node.js with PostgreSQL or SQLite for REST APIs.",
  },
  {
    q: "Are you open to both freelance projects and full-time roles?",
    a: "Yes! I'm available for scoped freelance product builds (MVP to production) as well as full-time Mobile, Frontend, or Full-Stack Developer roles, both remote and Indonesia-based.",
  },
  {
    q: "Can you take a Figma design and engineer the full product end-to-end?",
    a: "Absolutely. I pay close attention to spacing, typography, and micro-interactions while building the underlying database schema, authentication, and API endpoints.",
  },
  {
    q: "How do you keep code maintainable after handoff?",
    a: "Strict TypeScript/Dart typing, modular folder boundaries, clean Git commit history, environment templates, and concise documentation so your team can extend features easily.",
  },
];
