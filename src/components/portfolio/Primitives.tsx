"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PortfolioPage } from "./data";
import { getPageHref } from "./routes";

/* ==========================================================================
   1. Global Figma Selection Box (.pf-sel)
   Tracks any [data-pf-select="# Layer Name"] with rAF lerp + 8 handles
   ========================================================================== */
export function FigmaSelectionOverlay() {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const sizeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!finePointer.matches) return;

    let activeEl: HTMLElement | null = null;
    let visible = false;
    let pressing = false;
    let rafId = 0;

    const cur = { x: 0, y: 0, w: 0, h: 0 };
    const target = { x: 0, y: 0, w: 0, h: 0 };

    const syncTarget = () => {
      if (!activeEl || !activeEl.isConnected) {
        visible = false;
        activeEl = null;
        return;
      }
      const r = activeEl.getBoundingClientRect();
      target.x = r.left;
      target.y = r.top;
      target.w = r.width;
      target.h = r.height;
    };

    const tick = () => {
      const box = boxRef.current;
      if (box) {
        if (visible && activeEl) {
          syncTarget();
          const k = 0.3;
          cur.x += (target.x - cur.x) * k;
          cur.y += (target.y - cur.y) * k;
          cur.w += (target.w - cur.w) * k;
          cur.h += (target.h - cur.h) * k;

          box.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0)`;
          box.style.width = `${Math.max(0, cur.w).toFixed(2)}px`;
          box.style.height = `${Math.max(0, cur.h).toFixed(2)}px`;
          box.dataset.visible = "1";
          box.dataset.press = pressing ? "1" : "0";

          if (sizeRef.current) {
            sizeRef.current.textContent = `${Math.round(target.w)} × ${Math.round(target.h)}`;
          }
        } else {
          box.dataset.visible = "0";
          box.dataset.press = "0";
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const onPointerOver = (e: PointerEvent) => {
      const node = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-pf-select]");
      if (node) {
        const wasVisible = visible;
        activeEl = node;
        const r = node.getBoundingClientRect();
        target.x = r.left;
        target.y = r.top;
        target.w = r.width;
        target.h = r.height;

        if (!wasVisible) {
          cur.x = r.left - 10;
          cur.y = r.top - 10;
          cur.w = r.width + 20;
          cur.h = r.height + 20;
        }
        visible = true;
        if (labelRef.current) {
          const raw = node.getAttribute("data-pf-select") || "# Frame";
          labelRef.current.textContent = raw.replace(/^#\s*/, "");
        }
      } else {
        visible = false;
        activeEl = null;
      }
    };

    const onPointerLeaveWindow = () => {
      visible = false;
      activeEl = null;
      pressing = false;
    };

    const onPointerDown = () => {
      if (visible) pressing = true;
    };

    const onPointerUp = () => {
      pressing = false;
    };

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", onPointerLeaveWindow);

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", onPointerLeaveWindow);
    };
  }, []);

  return (
    <div ref={boxRef} className="pf-sel" data-visible="0" data-press="0" aria-hidden="true">
      <div className="pf-sel-label">
        <span className="pf-sel-label-hash">#</span>
        <span ref={labelRef}>Frame</span>
      </div>
      <span className="pf-sel-handle pf-sel-h-tl" />
      <span className="pf-sel-handle pf-sel-h-tc" />
      <span className="pf-sel-handle pf-sel-h-tr" />
      <span className="pf-sel-handle pf-sel-h-ml" />
      <span className="pf-sel-handle pf-sel-h-mr" />
      <span className="pf-sel-handle pf-sel-h-bl" />
      <span className="pf-sel-handle pf-sel-h-bc" />
      <span className="pf-sel-handle pf-sel-h-br" />
      <span ref={sizeRef} className="pf-sel-size">
        0 × 0
      </span>
    </div>
  );
}

/* ==========================================================================
   2. Cursor-Origin Radial Liquid Hover Button
   ========================================================================== */
interface RadialButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "solid" | "outline" | "lime" | "dark-outline";
  children: React.ReactNode;
}

export function RadialButton({
  variant = "solid",
  className = "",
  children,
  onPointerEnter,
  onPointerMove,
  ...rest
}: RadialButtonProps) {
  const updateOrigin = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const d = Math.hypot(rect.width, rect.height) * 2.15;
    el.style.setProperty("--fx", `${x}px`);
    el.style.setProperty("--fy", `${y}px`);
    el.style.setProperty("--fd", `${Math.ceil(d)}px`);
  };

  return (
    <button
      type="button"
      {...rest}
      onPointerEnter={(e) => {
        updateOrigin(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        updateOrigin(e);
        onPointerMove?.(e);
      }}
      className={`pf-btn pf-btn-${variant} ${className}`}
    >
      {children}
    </button>
  );
}

/* ==========================================================================
   3. Figma Smart Alignment Guides Wrapper (#ff3b5c)
   ========================================================================== */
export function SmartGuides({
  children,
  className = "",
  wideHorizontal = false,
}: {
  children: React.ReactNode;
  className?: string;
  wideHorizontal?: boolean;
}) {
  return (
    <span className={`pf-guide-wrap ${className}`}>
      <span className="pf-guide-v" aria-hidden="true" />
      <span
        className="pf-guide-h"
        style={wideHorizontal ? { right: "-140px" } : undefined}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

/* ==========================================================================
   4. Pulsing Availability Status Pill
   ========================================================================== */
export function StatusPill({ text = "Booking projects for January" }: { text?: string }) {
  return (
    <div
      className="inline-flex items-center gap-2.5 rounded-full bg-white px-3.5 py-2 text-[12px] font-medium text-[#0a0a0a]"
      style={{ border: "1px solid rgba(10,10,10,0.1)" }}
    >
      <span className="relative flex h-2.5 w-2.5 items-center justify-center">
        <span className="pf-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#d6ff3f]" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#d6ff3f] ring-1 ring-[#0a0a0a]/15" />
      </span>
      <span>{text}</span>
    </div>
  );
}

/* ==========================================================================
   5. Scroll Reveal Wrapper
   ========================================================================== */
export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`pf-reveal ${className}`}
      data-shown={shown ? "1" : "0"}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ==========================================================================
   6. Scroll-Linked Word-by-Word Reveal Statement (About Preview)
   ========================================================================== */
export function ScrollWordReveal({ text }: { text: string }) {
  const containerRef = useRef<HTMLParagraphElement | null>(null);
  const [progress, setProgress] = useState(0.35);
  const words = text.split(" ");

  useEffect(() => {
    const update = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const start = vh * 0.88;
      const end = vh * 0.34;
      const p = (start - rect.top) / (start - end);
      setProgress(Math.max(0.08, Math.min(1, p)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <p
      ref={containerRef}
      className="text-[28px] sm:text-[34px] lg:text-[40px] font-medium leading-[1.2] tracking-[-0.035em] text-[#0a0a0a]"
    >
      {words.map((word, idx) => {
        const threshold = idx / Math.max(1, words.length);
        const wordAlpha = Math.max(0.18, Math.min(1, (progress - threshold * 0.85) * 4.5));
        return (
          <span
            key={idx}
            style={{
              opacity: wordAlpha,
              transition: "opacity 0.18s linear",
            }}
            className="inline-block mr-[0.26em]"
          >
            {word}
          </span>
        );
      })}
    </p>
  );
}

/* ==========================================================================
   7. Top Floating Text Header (Matching existing FloatingHeader.tsx style)
   Normal bar at top -> fixed floating pill past 180px -> auto-hides on idle
   ========================================================================== */
interface TopHeaderProps {
  activePage: PortfolioPage;
  onNavigate: (page: PortfolioPage) => void;
  brandName?: string;
}

const NAV_ITEMS: { page: PortfolioPage; label: string }[] = [
  { page: "home", label: "Home" },
  { page: "about", label: "About" },
  { page: "work", label: "Projects" },
  { page: "journal", label: "Notes" },
];

const SCROLL_THRESHOLD = 180;
const IDLE_DELAY_MS = 2500;
const POINTER_REVEAL_ZONE_PX = 90;

export function FloatingTopHeader({
  activePage,
  onNavigate,
  brandName = "Adam.",
}: TopHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [isIdle, setIsIdle] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Scroll threshold & idle auto-hide (matching existing FloatingHeader)
  useEffect(() => {
    let idleTimer: number | undefined;

    const update = () => {
      const pastThreshold = window.scrollY > SCROLL_THRESHOLD;
      setScrolled(pastThreshold);
      setIsIdle(false);
      window.clearTimeout(idleTimer);
      if (pastThreshold) {
        idleTimer = window.setTimeout(() => setIsIdle(true), IDLE_DELAY_MS);
      }
    };

    const raf = window.requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.clearTimeout(idleTimer);
    };
  }, []);

  // Reveal idle pill when pointer moves near top of viewport
  useEffect(() => {
    if (!isIdle) return;
    const onMove = (e: MouseEvent) => {
      if (e.clientY <= POINTER_REVEAL_ZONE_PX) setIsIdle(false);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [isIdle]);

  // Escape closes mobile menu + keyboard shortcuts H/W/A/J/C
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const key = e.key.toLowerCase();
      if (key === "h") onNavigate("home");
      else if (key === "w" || key === "p") onNavigate("work");
      else if (key === "a") onNavigate("about");
      else if (key === "j" || key === "n") onNavigate("journal");
      else if (key === "c") onNavigate("contact");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onNavigate]);

  const effectiveActive =
    activePage === "case-study"
      ? "work"
      : activePage === "note"
        ? "journal"
        : activePage;
  const idle = scrolled && isIdle && !menuOpen;

  const handleSelect = (page: PortfolioPage) => {
    setMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className={`pf-nav${scrolled ? " is-scrolled" : ""}${idle ? " is-idle" : ""}`}>
      <div className="pf-nav-inner">
        <Link
          href={getPageHref("home")}
          onClick={() => setMenuOpen(false)}
          className="cursor-pointer bg-transparent border-0 p-0 text-[20px] font-semibold tracking-[-0.04em] text-[#0a0a0a] whitespace-nowrap no-underline"
        >
          {brandName}
        </Link>

        <nav className="pf-nav-links" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.page}
              href={getPageHref(item.page)}
              className="pf-nav-link no-underline"
              aria-current={effectiveActive === item.page ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="pf-nav-cta-wrap">
          <RadialButton
            variant="solid"
            className="py-2.5 px-5 text-[13px]"
            onClick={() => handleSelect("contact")}
          >
            Contact
          </RadialButton>
        </div>

        <button
          type="button"
          className="pf-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="pf-mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span />
          <span />
        </button>
      </div>

      <nav
        id="pf-mobile-menu"
        className={`pf-mobile-menu${menuOpen ? "" : " is-closed"}`}
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.page}
            href={getPageHref(item.page)}
            className="pf-mobile-link no-underline"
            aria-current={effectiveActive === item.page ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            <span>{item.label}</span>
            <span className="text-[#8a8a8a]" aria-hidden="true">
              ↗
            </span>
          </Link>
        ))}
        <Link
          href={getPageHref("contact")}
          className="pf-mobile-link no-underline"
          aria-current={effectiveActive === "contact" ? "page" : undefined}
          onClick={() => setMenuOpen(false)}
        >
          <span>Contact</span>
          <span className="text-[#8a8a8a]" aria-hidden="true">
            ↗
          </span>
        </Link>
      </nav>
    </header>
  );
}

/* ==========================================================================
   8. FAQ Accordion (Hover +10px indent, #d6ff3f rotating × circle)
   ========================================================================== */
export function FaqAccordion({ items }: { items: { id?: string; q: string; a: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto w-full max-w-[860px] divide-y divide-[#0a0a0a]/10 border-y border-[#0a0a0a]/10">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.id || `${item.q}-${idx}`} className="group">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full cursor-pointer items-center justify-between gap-6 py-6 text-left"
            >
              <span
                className="text-[18px] font-medium leading-[1.35] tracking-[-0.02em] text-[#0a0a0a] transition-transform duration-500 group-hover:translate-x-2.5"
                style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
              >
                {item.q}
              </span>
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-500"
                style={{
                  backgroundColor: isOpen ? "#d6ff3f" : "transparent",
                  borderColor: isOpen ? "#d6ff3f" : "rgba(10,10,10,0.14)",
                  transform: isOpen ? "rotate(45deg)" : "rotate(0deg)",
                  transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M7 2.2V11.8M2.2 7H11.8"
                    stroke="#0a0a0a"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </button>
            <div
              className="grid transition-all duration-500"
              style={{
                gridTemplateRows: isOpen ? "1fr" : "0fr",
                transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              <div className="overflow-hidden">
                <p className="max-w-[680px] pb-6 text-[15px] leading-[1.6] text-[#605f5f]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
