"use client";

import React from "react";
import type { JournalArticle, ProcessStep, ProjectItem, ServiceItem } from "./data";

/* ==========================================================================
   Developer-Focused Visual Artwork Components
   Live UI mockups, terminal frames, API telemetry & mobile architecture cards
   ========================================================================== */

export function ProjectVisual({ type }: { type: ProjectItem["visualType"] }) {
  switch (type) {
    case "pulsepay":
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#121418] p-6 flex items-center justify-center">
          <div
            className="absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(circle at 22% 20%, rgba(214,255,63,0.18), transparent 46%), radial-gradient(circle at 80% 85%, rgba(92,130,255,0.2), transparent 50%)",
            }}
          />
          <div className="relative z-10 flex items-center gap-4">
            {/* Mobile POS Frame */}
            <div className="w-[186px] rounded-[24px] border-[4px] border-white/15 bg-[#1a1d24] p-3.5 shadow-2xl">
              <div className="flex items-center justify-between text-[10px] font-mono text-white/50">
                <span>FLUTTER POS</span>
                <span className="text-[#d6ff3f]">● SYNC</span>
              </div>
              <div className="mt-3 rounded-[10px] bg-[#0a0a0a] p-3 border border-white/10">
                <p className="text-[10px] text-white/45">QRIS Total</p>
                <p className="pf-tabular mt-0.5 text-[18px] font-semibold text-white">Rp 148.500</p>
                <span className="mt-2 inline-block rounded-full bg-[#d6ff3f] px-2 py-0.5 text-[9px] font-bold text-[#0a0a0a]">
                  IDEMPOTENT OK
                </span>
              </div>
              <div className="mt-2.5 space-y-1.5 font-mono text-[9px] text-white/65">
                <div className="flex justify-between">
                  <span>Outbox queue</span>
                  <span className="text-[#d6ff3f]">0 pending</span>
                </div>
                <div className="flex justify-between">
                  <span>SQLite WAL</span>
                  <span>1.9s</span>
                </div>
              </div>
            </div>

            {/* Side API Card */}
            <div className="hidden sm:block w-[180px] rounded-[14px] border border-white/12 bg-[#171a21]/95 p-3.5 font-mono text-[10px] text-white/75 shadow-xl">
              <p className="text-[#d6ff3f]">POST /v1/settlements</p>
              <p className="mt-2 text-white/45">200 OK, 38ms</p>
              <div className="mt-2.5 rounded bg-black/50 p-2 text-[9px] leading-relaxed text-white/70">
                {`{ "status": "paid",`}
                <br />
                {`  "retry": 0 }`}
              </div>
            </div>
          </div>
        </div>
      );

    case "trackflow":
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#eceee9] p-6 flex items-center justify-center">
          <div
            className="absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(10,10,10,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(10,10,10,0.08) 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
          />
          <div className="relative z-10 w-full max-w-[420px] rounded-[16px] border border-[#0a0a0a]/12 bg-white p-4 shadow-[0_24px_50px_-22px_rgba(0,0,0,0.28)]">
            <div className="flex items-center justify-between pb-3 border-b border-[#0a0a0a]/10">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff3b5c]" />
                <span className="font-mono text-[11px] font-semibold text-[#0a0a0a]">
                  trackflow / live-dispatch
                </span>
              </div>
              <span className="rounded-full bg-[#0a0a0a] px-2.5 py-0.5 font-mono text-[10px] text-[#d6ff3f]">
                42ms p95
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {[
                { id: "SHP-9041", route: "SBY → MDN", state: "IN TRANSIT", ok: true },
                { id: "SHP-9042", route: "JKT → SBY", state: "DELIVERED", ok: true },
                { id: "SHP-9043", route: "BDG → SMG", state: "SYNCING", ok: false },
              ].map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between rounded-[9px] bg-[#f4f4f4] px-3 py-2 text-[11px]"
                >
                  <span className="font-mono font-semibold text-[#0a0a0a]">{row.id}</span>
                  <span className="text-[#605f5f]">{row.route}</span>
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold"
                    style={{
                      background: row.ok ? "#d6ff3f" : "#0a0a0a",
                      color: row.ok ? "#0a0a0a" : "#ffffff",
                    }}
                  >
                    {row.state}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "devkit":
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#101012] p-6 flex items-center justify-center">
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)",
              backgroundSize: "34px 34px",
            }}
          />
          <div className="relative z-10 grid grid-cols-3 gap-3 w-full max-w-[390px]">
            <div className="col-span-2 rounded-[12px] border border-white/14 bg-[#19191d] p-4">
              <p className="font-mono text-[10px] text-[#d6ff3f]">@devkit/react v1.4</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#d6ff3f] px-3 py-1 text-[11px] font-semibold text-[#0a0a0a]">
                  &lt;Dialog /&gt;
                </span>
                <span className="rounded-full border border-white/20 px-3 py-1 text-[11px] text-white">
                  &lt;CmdK /&gt;
                </span>
              </div>
            </div>
            <div className="rounded-[12px] bg-[#d6ff3f] p-3 text-[#0a0a0a] flex flex-col justify-between">
              <span className="font-mono text-[10px] font-bold">A11Y</span>
              <span className="pf-tabular text-[22px] font-semibold tracking-[-0.04em]">100</span>
            </div>
            <div className="col-span-3 flex items-center justify-between rounded-[12px] border border-white/12 bg-[#16161a] px-4 py-3 font-mono text-[11px] text-white/75">
              <span>48 primitives, 11kB gzip</span>
              <span className="text-[#ff3b5c]">strict: true</span>
            </div>
          </div>
        </div>
      );

    case "gatekeeper":
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#181a20] p-6 flex items-center justify-center">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 80% 20%, rgba(255,59,92,0.2), transparent 45%), radial-gradient(circle at 18% 82%, rgba(214,255,63,0.14), transparent 50%)",
            }}
          />
          <div className="relative z-10 w-full max-w-[400px] rounded-[14px] border border-white/12 bg-[#0d0e12] p-4 font-mono text-[11px] text-white/80 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-[10px] text-white/45">
              <span>gatekeeper-worker / redis:6379</span>
              <span className="text-[#d6ff3f]">12k req/m</span>
            </div>
            <div className="mt-3 space-y-1.5 leading-relaxed">
              <p>
                <span className="text-[#d6ff3f]">✓</span> JWT rotated, tenant=merchant_09
              </p>
              <p>
                <span className="text-[#d6ff3f]">✓</span> HMAC-SHA256 signed webhook #4812
              </p>
              <p>
                <span className="text-[#ff3b5c]">!</span> RateLimit 429 blocked, 103.14.x.x
              </p>
              <p className="text-white/45">queue.depth=0, uptime=99.98%</p>
            </div>
          </div>
        </div>
      );

    case "fieldops":
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#dfe5dc] p-6 flex items-center justify-center">
          <div className="relative z-10 w-[212px] rounded-[26px] border-[5px] border-[#0a0a0a] bg-white p-4 shadow-[0_28px_56px_-20px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold text-[#0a0a0a]">
                TOWER #JT-44
              </span>
              <span className="rounded bg-[#0a0a0a] px-1.5 py-0.5 font-mono text-[9px] text-[#d6ff3f]">
                OFFLINE
              </span>
            </div>
            <div className="mt-3 rounded-[10px] bg-[#0a0a0a] p-3 text-white">
              <p className="text-[10px] text-white/55">WebP Compress Isolate</p>
              <p className="mt-0.5 font-mono text-[14px] font-semibold text-[#d6ff3f]">
                8.2MB → 410KB
              </p>
            </div>
            <div className="mt-3 space-y-1.5 text-[10px] font-medium text-[#0a0a0a]">
              <div className="flex justify-between rounded bg-[#f4f4f4] px-2.5 py-1.5">
                <span>GPS EXIF verified</span>
                <span>✓</span>
              </div>
              <div className="flex justify-between rounded bg-[#f4f4f4] px-2.5 py-1.5">
                <span>Auto-sync on 4G</span>
                <span>✓</span>
              </div>
            </div>
          </div>
        </div>
      );

    case "metricpulse":
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#14161a] p-6 flex items-center justify-center">
          <div className="relative z-10 w-full max-w-[400px] rounded-[14px] border border-white/12 bg-[#1c1f26] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-white">
                api.production.id
              </span>
              <span className="rounded-full bg-[#d6ff3f] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0a0a0a]">
                99.99% UP
              </span>
            </div>
            <div className="mt-4 flex items-end gap-1.5 h-16">
              {[90, 96, 100, 95, 100, 100, 88, 100, 100, 94, 100, 100, 98, 100, 100, 100].map(
                (v, idx) => (
                  <div
                    key={idx}
                    className="flex-1 rounded-sm"
                    style={{
                      height: `${v}%`,
                      backgroundColor: idx === 6 ? "#ff3b5c" : "#d6ff3f",
                      opacity: idx === 6 ? 1 : 0.85,
                    }}
                  />
                )
              )}
            </div>
            <div className="mt-3 flex justify-between font-mono text-[10px] text-white/50">
              <span>RAM: 84MB</span>
              <span>SSE Stream, 220ms alert</span>
            </div>
          </div>
        </div>
      );
  }
}

export function ServiceVisual({ theme }: { theme: ServiceItem["visualTheme"] }) {
  if (theme === "mobile") {
    return (
      <div
        className="relative h-full w-full overflow-hidden flex items-center justify-center"
        style={{
          background: "linear-gradient(145deg, #1b2238 0%, #2c3e7a 52%, #111524 100%)",
        }}
      >
        <div className="w-[120px] rounded-[20px] border-[3px] border-white/30 bg-[#0d1018]/90 p-3 shadow-2xl -rotate-6">
          <div className="h-1.5 w-8 mx-auto rounded-full bg-white/25 mb-2.5" />
          <div className="rounded-[8px] bg-[#d6ff3f] p-2 text-[#0a0a0a] font-mono text-[9px] font-bold">
            60 FPS
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="h-2 w-full rounded bg-white/20" />
            <div className="h-2 w-3/4 rounded bg-white/15" />
          </div>
        </div>
      </div>
    );
  }

  if (theme === "frontend") {
    return (
      <div
        className="relative h-full w-full overflow-hidden flex items-center justify-center p-4"
        style={{
          background: "linear-gradient(145deg, #16161a 0%, #2b2c36 55%, #0e0e12 100%)",
        }}
      >
        <div className="w-full max-w-[210px] rounded-[12px] border border-white/15 bg-black/55 p-3 font-mono text-[10px] text-white/80">
          <p className="text-[#d6ff3f]">&lt;AppRouter /&gt;</p>
          <p className="mt-1.5 text-white/55">RSC + TypeScript</p>
          <p className="mt-1 text-white/55">LCP 0.8s, CLS 0.00</p>
        </div>
      </div>
    );
  }

  if (theme === "backend") {
    return (
      <div
        className="relative h-full w-full overflow-hidden flex items-center justify-center p-4"
        style={{
          background: "linear-gradient(145deg, #271a38 0%, #503382 50%, #150e20 100%)",
        }}
      >
        <div className="flex flex-col gap-2 w-full max-w-[200px] font-mono text-[10px]">
          <div className="flex justify-between rounded-[8px] bg-black/55 px-3 py-2 text-white border border-white/12">
            <span>GET /api/v1</span>
            <span className="text-[#d6ff3f]">200</span>
          </div>
          <div className="flex justify-between rounded-[8px] bg-black/55 px-3 py-2 text-white border border-white/12">
            <span>Redis Queue</span>
            <span className="text-[#d6ff3f]">ACTIVE</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden flex items-center justify-center"
      style={{
        background: "linear-gradient(145deg, #dfe4db 0%, #b5c1ad 100%)",
      }}
    >
      <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border-[6px] border-[#0a0a0a] bg-[#d6ff3f] text-[#0a0a0a] shadow-xl">
        <span className="pf-tabular text-[30px] font-bold leading-none">99</span>
        <span className="font-mono text-[9px] font-semibold uppercase mt-1">Vitals</span>
      </div>
    </div>
  );
}

export function ProcessVisual({ theme }: { theme: ProcessStep["visualTheme"] }) {
  const styles: Record<
    ProcessStep["visualTheme"],
    { bg: string; tag: string; command: string; detail: string }
  > = {
    architecture: {
      bg: "linear-gradient(135deg, #151820 0%, #2a3140 100%)",
      tag: "ERD + OpenAPI Spec",
      command: "$ prisma validate && openapi-ts",
      detail: "Schema design, auth boundaries, error contracts",
    },
    build: {
      bg: "linear-gradient(135deg, #221b38 0%, #4e3794 55%, #161128 100%)",
      tag: "Type-Safe Slices",
      command: "$ git commit -m 'feat: offline sync queue'",
      detail: "Flutter + Next.js + Laravel vertical PRs",
    },
    qa: {
      bg: "linear-gradient(135deg, #201c18 0%, #4b3d2f 55%, #161310 100%)",
      tag: "CI & Profiling",
      command: "$ tsc --noEmit && php artisan test",
      detail: "Latency budgets and real-device 60fps checks",
    },
    deploy: {
      bg: "linear-gradient(135deg, #dfe4e9 0%, #b8c4ce 100%)",
      tag: "Zero-Downtime Ship",
      command: "$ docker compose up -d --build",
      detail: "Env templates, monitoring, clean README",
    },
  };

  const s = styles[theme];
  const isLight = theme === "deploy";

  return (
    <div
      className="relative h-full min-h-[230px] w-full overflow-hidden p-6 flex flex-col justify-between"
      style={{ background: s.bg }}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: isLight
            ? "radial-gradient(#0a0a0a 1px, transparent 1px)"
            : "radial-gradient(#ffffff 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />
      <span
        className="relative z-10 inline-flex w-fit items-center rounded-full px-3 py-1 font-mono text-[11px] font-semibold"
        style={{
          background: isLight ? "#0a0a0a" : "#d6ff3f",
          color: isLight ? "#d6ff3f" : "#0a0a0a",
        }}
      >
        {s.tag}
      </span>

      <div
        className="relative z-10 rounded-[12px] p-3.5 backdrop-blur-md"
        style={{
          background: isLight ? "rgba(255,255,255,0.82)" : "rgba(10,10,10,0.52)",
          border: isLight
            ? "1px solid rgba(10,10,10,0.1)"
            : "1px solid rgba(255,255,255,0.14)",
          color: isLight ? "#0a0a0a" : "#ffffff",
        }}
      >
        <p
          className="font-mono text-[11px] truncate"
          style={{ color: isLight ? "#0a0a0a" : "#d6ff3f" }}
        >
          {s.command}
        </p>
        <p className="mt-1 text-[12px] opacity-80">{s.detail}</p>
      </div>
    </div>
  );
}

export function JournalVisual({ theme }: { theme: JournalArticle["visualTheme"] }) {
  const palette: Record<
    JournalArticle["visualTheme"],
    { bg: string; accent: string; caption: string; snippet: string }
  > = {
    offline: {
      bg: "linear-gradient(135deg, #14171f 0%, #263147 55%, #0e1015 100%)",
      accent: "#d6ff3f",
      caption: "MOBILE / SQLITE OUTBOX",
      snippet: "Idempotency-Key: uuid_v7()",
    },
    lcp: {
      bg: "linear-gradient(145deg, #efeee9 0%, #d8d5cc 100%)",
      accent: "#0a0a0a",
      caption: "FRONTEND / CORE WEB VITALS",
      snippet: "LCP 2.4s → 0.85s",
    },
    laravel: {
      bg: "linear-gradient(135deg, #1b1724 0%, #3d2a54 100%)",
      accent: "#d6ff3f",
      caption: "BACKEND / LARAVEL API",
      snippet: "ShouldQueue + HMAC-256",
    },
    motion: {
      bg: "linear-gradient(135deg, #19191d 0%, #34343f 100%)",
      accent: "#ff3b5c",
      caption: "UI ENGINEERING / MOTION",
      snippet: "cubic-bezier(0.16, 1, 0.3, 1)",
    },
    migrations: {
      bg: "linear-gradient(135deg, #e1e5de 0%, #bbc5b3 100%)",
      accent: "#0a0a0a",
      caption: "DEVOPS / POSTGRES",
      snippet: "ALTER TABLE ADD COLUMN",
    },
  };

  const p = palette[theme];
  const darkText = theme === "lcp" || theme === "migrations";

  return (
    <div
      className="relative h-full w-full overflow-hidden p-6 flex flex-col justify-between"
      style={{ background: p.bg }}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `linear-gradient(to right, ${darkText ? "#0a0a0a" : "#ffffff"} 1px, transparent 1px), linear-gradient(to bottom, ${darkText ? "#0a0a0a" : "#ffffff"} 1px, transparent 1px)`,
          backgroundSize: "38px 38px",
        }}
      />
      <div className="relative z-10 flex items-center justify-between">
        <span
          className="font-mono text-[10px] tracking-[0.12em]"
          style={{ color: darkText ? "rgba(10,10,10,0.62)" : "rgba(255,255,255,0.68)" }}
        >
          {p.caption}
        </span>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.accent }} />
      </div>
      <div
        className="relative z-10 rounded-[10px] px-3.5 py-2.5 font-mono text-[11px]"
        style={{
          background: darkText ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.42)",
          border: `1px solid ${darkText ? "rgba(10,10,10,0.12)" : "rgba(255,255,255,0.14)"}`,
          color: darkText ? "#0a0a0a" : "#d6ff3f",
        }}
      >
        {p.snippet}
      </div>
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "PF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function PortraitVisual({
  name,
  role,
  variant = "frame",
}: {
  name: string;
  role?: string;
  variant?: "frame" | "polaroid" | "fan";
}) {
  const initials = getInitials(name);
  const isPolaroid = variant === "polaroid";
  const isFan = variant === "fan";

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden select-none"
      style={{
        background: isPolaroid
          ? "linear-gradient(145deg, #171a20 0%, #0e1015 100%)"
          : "linear-gradient(155deg, #14171f 0%, #1c202a 55%, #0d0f14 100%)",
        padding: isFan ? "18px" : "24px",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(circle at 22% 18%, rgba(214,255,63,0.18), transparent 48%), radial-gradient(circle at 82% 84%, rgba(255,255,255,0.08), transparent 52%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)",
          backgroundSize: "34px 34px",
        }}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[10px] tracking-[0.12em] text-white/55">
        <span>PORTRAIT</span>
        <span className="h-2 w-2 rounded-full bg-[#d6ff3f]" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        <div
          className="flex items-center justify-center rounded-full border border-[#d6ff3f]/35 bg-[#d6ff3f]/12 font-semibold tracking-[-0.04em] text-[#d6ff3f] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)]"
          style={{
            width: isFan ? 88 : 116,
            height: isFan ? 88 : 116,
            fontSize: isFan ? 30 : 40,
          }}
        >
          {initials}
        </div>
        {!isPolaroid && (
          <p className="mt-4 max-w-[240px] truncate text-[14px] font-medium text-white/90">
            {name}
          </p>
        )}
        {!isPolaroid && role && (
          <p className="mt-1 max-w-[220px] truncate font-mono text-[10px] text-white/50">
            {role}
          </p>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between rounded-[9px] border border-white/10 bg-black/35 px-3 py-2 font-mono text-[10px] text-white/60 backdrop-blur-sm">
        <span className="truncate">no_photo_attached</span>
        <span className="text-[#d6ff3f]">FALLBACK</span>
      </div>
    </div>
  );
}
