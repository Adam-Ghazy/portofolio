"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  DEV_ROLES_CYCLE,
  JOURNAL_ARTICLES,
  PR_REVIEW_COMMENTS,
  PROCESS_STEPS,
  SERVICES,
  type ProjectItem,
  type SnaplinePage,
} from "./data";
import type { PortfolioProfile } from "./usePortfolioData";
import {
  RadialButton,
  Reveal,
  ScrollWordReveal,
  SmartGuides,
} from "./Primitives";
import { JournalVisual, ProcessVisual, ProjectVisual, ServiceVisual } from "./Visuals";

interface HomeViewProps {
  profile: PortfolioProfile;
  projects: ProjectItem[];
  coreStack: string[];
  onNavigate: (page: SnaplinePage) => void;
  onOpenProject: (project: ProjectItem) => void;
}

function useTypewriter(words: string[]) {
  const [wordIdx, setWordIdx] = useState(0);
  const [charCount, setCharCount] = useState(words[0].length);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = words[wordIdx];
    let delay = deleting ? 42 : 72;

    if (!deleting && charCount === current.length) {
      delay = 2200;
    } else if (deleting && charCount === 0) {
      delay = 340;
    }

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (charCount < current.length) {
          setCharCount((c) => c + 1);
        } else {
          setDeleting(true);
        }
      } else {
        if (charCount > 0) {
          setCharCount((c) => c - 1);
        } else {
          setDeleting(false);
          setWordIdx((i) => (i + 1) % words.length);
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [words, wordIdx, charCount, deleting]);

  return words[wordIdx].slice(0, charCount);
}

/* ==========================================================================
   Interactive Resizable Developer Viewport Frame (<DeveloperFrame />)
   Shows live responsive breakpoint tag + PR review comment + build pill
   ========================================================================== */
function ResizableDevFrame({ photoUrl, fullName }: { photoUrl: string; fullName: string }) {
  const [size, setSize] = useState({ w: 430, h: 520 });
  const [commentIdx, setCommentIdx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startW: number;
    startH: number;
    dxSign: number;
    dySign: number;
  } | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCommentIdx((i) => (i + 1) % PR_REVIEW_COMMENTS.length);
    }, 3400);
    return () => window.clearInterval(interval);
  }, []);

  const startResize = (dxSign: number, dySign: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startW: size.w,
      startH: size.h,
      dxSign,
      dySign,
    };
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const { startX, startY, startW, startH, dxSign, dySign } = dragRef.current;
    const nextW = Math.max(260, Math.min(500, Math.round(startW + (e.clientX - startX) * dxSign)));
    const nextH = Math.max(300, Math.min(590, Math.round(startH + (e.clientY - startY) * dySign)));
    setSize({ w: nextW, h: nextH });
  };

  const onEnd = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  const handles: { pos: string; cursor: string; dx: number; dy: number }[] = [
    { pos: "top-0 left-0 -translate-x-1/2 -translate-y-1/2", cursor: "nwse-resize", dx: -1, dy: -1 },
    { pos: "top-0 left-1/2 -translate-x-1/2 -translate-y-1/2", cursor: "ns-resize", dx: 0, dy: -1 },
    { pos: "top-0 left-full -translate-x-1/2 -translate-y-1/2", cursor: "nesw-resize", dx: 1, dy: -1 },
    { pos: "top-1/2 left-0 -translate-x-1/2 -translate-y-1/2", cursor: "ew-resize", dx: -1, dy: 0 },
    { pos: "top-1/2 left-full -translate-x-1/2 -translate-y-1/2", cursor: "ew-resize", dx: 1, dy: 0 },
    { pos: "top-full left-0 -translate-x-1/2 -translate-y-1/2", cursor: "nesw-resize", dx: -1, dy: 1 },
    { pos: "top-full left-1/2 -translate-x-1/2 -translate-y-1/2", cursor: "ns-resize", dx: 0, dy: 1 },
    { pos: "top-full left-full -translate-x-1/2 -translate-y-1/2", cursor: "nwse-resize", dx: 1, dy: 1 },
  ];

  return (
    <div className="relative flex flex-col items-center lg:items-end justify-center pt-5">
      <div
        className="relative max-w-full select-none"
        style={{
          width: `min(100%, ${size.w}px)`,
          height: `${size.h}px`,
          transition: isDragging
            ? "none"
            : "width 0.35s cubic-bezier(0.16,1,0.3,1), height 0.35s cubic-bezier(0.16,1,0.3,1)",
        }}
        onDoubleClick={() => setSize({ w: 430, h: 520 })}
      >
        {/* Top-left Frame label */}
        <div className="absolute -top-6 left-0 flex items-center gap-1.5 text-[11px] font-medium text-[#605f5f]">
          <span className="text-[#8a8a8a]">#</span>
          <span>adam-portrait.webp</span>
        </div>

        {/* Bounding Box Frame */}
        <div
          className="relative h-full w-full overflow-hidden border-[1.5px] border-[#0a0a0a] bg-[#dcdcdc]"
          style={{
            backgroundColor: isDragging ? "rgba(214,255,63,0.12)" : undefined,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt={fullName}
            draggable={false}
            className="h-full w-full object-cover object-top"
          />

          {/* Tech Lead PR Review Comment Bubble */}
          <div className="pointer-events-none absolute bottom-4 right-4 z-10 max-w-[220px] rounded-[12px] bg-white px-3.5 py-2.5 shadow-[0_14px_30px_-10px_rgba(0,0,0,0.32)] border border-[#0a0a0a]/8">
            <p className="text-[10px] font-medium text-[#8a8a8a]">Budi, Tech Lead</p>
            <p key={commentIdx} className="mt-0.5 text-[12px] font-medium text-[#0a0a0a]">
              {PR_REVIEW_COMMENTS[commentIdx]}
            </p>
          </div>
        </div>

        {/* 8 Draggable Resize Handles */}
        {handles.map((h, i) => (
          <div
            key={i}
            onPointerDown={startResize(h.dx, h.dy)}
            onPointerMove={onMove}
            onPointerUp={onEnd}
            onPointerCancel={onEnd}
            title="Drag handle to test responsive bounds (double-click to reset)"
            className={`absolute z-30 h-[10px] w-[10px] border-[1.5px] border-[#0a0a0a] bg-white transition-transform duration-200 hover:scale-125 ${h.pos}`}
            style={{ cursor: h.cursor, touchAction: "none" }}
          />
        ))}

        {/* Bottom Live Dimension Pill + Helper Text */}
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="hidden sm:inline-block w-[110px]" />
          <span className="snp-tabular rounded-[5px] bg-[#d6ff3f] px-2.5 py-1 text-[11px] font-semibold text-[#0a0a0a] shadow-sm">
            {size.w} × {size.h}
          </span>
          <span className="text-[11px] text-[#8a8a8a] whitespace-nowrap">
            Drag a handle to resize me
          </span>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   CI/CD Pipeline Noodle Connector (Desktop)
   ========================================================================== */
function PipelineNoodle({ direction, label }: { direction: "ltr" | "rtl"; label: string }) {
  const path =
    direction === "ltr"
      ? "M 18 16 C 250 16, 340 24, 340 90"
      : "M 340 16 C 108 16, 18 24, 18 90";

  const startX = direction === "ltr" ? 18 : 340;
  const endX = direction === "ltr" ? 340 : 18;

  return (
    <div className="relative hidden lg:flex justify-center -my-3 pointer-events-none select-none z-10">
      <svg width="360" height="104" viewBox="0 0 360 104" fill="none" className="overflow-visible">
        <path d={path} stroke="#0a0a0a" strokeWidth="1.25" fill="none" />
        <circle cx={startX} cy="16" r="4.5" fill="#ffffff" stroke="#0a0a0a" strokeWidth="1.5" />
        <text
          x={direction === "ltr" ? 38 : 254}
          y="10"
          fill="#605f5f"
          fontSize="11"
          fontFamily="Geist, sans-serif"
          fontWeight="500"
        >
          {label}
        </text>
        <path
          d={`M ${endX - 5} 84 L ${endX} 92 L ${endX + 5} 84`}
          stroke="#0a0a0a"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <circle r="4.5" fill="#d6ff3f" stroke="#0a0a0a" strokeWidth="1.3">
          <animateMotion dur="2.5s" repeatCount="indefinite" path={path} />
        </circle>
      </svg>
    </div>
  );
}

/* ==========================================================================
   Main Developer Home View
   ========================================================================== */
export function HomeView({
  profile,
  projects,
  coreStack,
  onNavigate,
  onOpenProject,
}: HomeViewProps) {
  const typedRole = useTypewriter(DEV_ROLES_CYCLE);
  const displayName = profile.fullName.split(" ").slice(0, 2).join(" ");

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="snapline-container pt-2 pb-12 lg:pt-4 lg:pb-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 relative">
            <h1 className="text-[42px] sm:text-[60px] xl:text-[74px] font-semibold leading-[1.06] tracking-[-0.045em]">
              <span className="block text-[#8a8a8a]">Hello, I&apos;m</span>
              <span className="block text-[#0a0a0a]">
                <SmartGuides wideHorizontal>{displayName},</SmartGuides>
              </span>
              <span className="block text-[#0a0a0a] min-h-[1.08em]">
                a {typedRole}
                <span className="snp-caret" aria-hidden="true" />
              </span>
            </h1>

            {/* Intro */}
            <div className="relative mt-6 max-w-[510px]">
              <p className="text-[16px] leading-[1.58] text-[#605f5f]">
                I build resilient mobile apps, fast Next.js frontends, and clean Laravel REST APIs,
                turning messy business workflows into type-safe software that ships smoothly.
              </p>
            </div>

            {/* Dual Radial CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <RadialButton variant="solid" onClick={() => onNavigate("work")}>
                Explore projects
              </RadialButton>
              <RadialButton variant="outline" onClick={() => onNavigate("contact")}>
                Say hello
              </RadialButton>
            </div>

            {/* Core Stack Strip (Clean Editorial Typography) */}
            <div className="mt-10 pt-5 border-t border-[#0a0a0a]/8">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8a8a]">
                Core stack &amp; runtime
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-x-7 gap-y-2.5 text-[15px] font-semibold tracking-[-0.025em] text-[#605f5f]">
                {coreStack.map((tech) => (
                  <span key={tech} className="opacity-75 hover:opacity-100 transition-opacity">
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Resizable Developer Frame */}
          <div className="lg:col-span-5">
            <ResizableDevFrame photoUrl={profile.photoUrl} fullName={profile.fullName} />
          </div>
        </div>
      </section>

      {/* 2. SELECTED PROJECTS */}
      <section className="snapline-container py-10 lg:py-14">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8 lg:mb-10">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              Selected projects
            </h2>
            <RadialButton variant="outline" onClick={() => onNavigate("work")}>
              All projects
            </RadialButton>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-7 gap-y-10">
          {projects.slice(0, 4).map((project, idx) => (
            <Reveal key={project.id} delay={idx * 70}>
              <article onClick={() => onOpenProject(project)} className="group cursor-pointer">
                <div
                  data-snp-select={`# Project / ${project.title}`}
                  className="aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-[#ececec]"
                >
                  <div
                    className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
                    style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                  >
                    {project.imageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ProjectVisual type={project.visualType} />
                    )}
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <h3 className="text-[20px] font-semibold tracking-[-0.03em] text-[#0a0a0a] group-hover:underline underline-offset-4">
                    {project.title}
                  </h3>
                  <span className="text-[13px] text-[#8a8a8a] snp-tabular">
                    {project.category}, {project.year}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] leading-[1.5] text-[#605f5f]">
                  {project.summary}
                </p>
                <p className="mt-2 text-[12px] text-[#8a8a8a]">
                  {project.stack.join(", ")}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3. ABOUT PREVIEW BAND (Bold Polaroid + Statement + Stacked Focus & CTA) */}
      <section className="snapline-container py-8 lg:py-12">
        <Reveal>
          <div className="rounded-[24px] bg-[#ececec] px-7 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-16">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 lg:items-center">
              {/* Giant Tilted Acid-Lime Duotone Polaroid (matches Snapline scale) */}
              <div className="lg:col-span-5 flex justify-center">
                <div
                  data-snp-select="# Polaroid / Adam"
                  className="w-full max-w-[420px] xl:max-w-[470px] bg-white p-4 pb-6 sm:p-5 sm:pb-8 shadow-[0_36px_70px_-28px_rgba(0,0,0,0.42)] -rotate-[2.5deg] hover:rotate-0 transition-transform duration-700"
                  style={{ transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)" }}
                >
                  <div className="relative aspect-[4/4.7] w-full overflow-hidden bg-[#d6ff3f]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={profile.photoUrl}
                      alt={profile.fullName}
                      className="h-full w-full object-cover object-top scale-110 grayscale brightness-125 contrast-110 mix-blend-multiply"
                    />
                  </div>
                  <div className="mt-5">
                    <p className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.03em] text-[#0a0a0a]">
                      {profile.fullName}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#8a8a8a]">
                      {profile.role}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Statement -> Stack Row -> Left-Aligned CTA */}
              <div className="lg:col-span-7">
                <ScrollWordReveal text={profile.aboutStatement} />

                <div className="mt-9">
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8a8a]">
                    Production focus
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-7 gap-y-2 text-[15px] font-semibold tracking-[-0.02em] text-[#605f5f]">
                    {coreStack.slice(0, 5).map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                </div>

                <div className="mt-8">
                  <RadialButton variant="solid" onClick={() => onNavigate("about")}>
                    More about me
                  </RadialButton>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 4. ENGINEERING CAPABILITIES (4-Col Full-Bleed Hover) */}
      <section className="snapline-container py-10 lg:py-14">
        <Reveal>
          <div className="max-w-[590px] mb-8 lg:mb-10">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              What I can build for you
            </h2>
            <p className="mt-4 text-[16px] leading-[1.55] text-[#605f5f]">
              End-to-end engineering from mobile screens to backend APIs, written to stay readable
              and fast long after launch day.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {SERVICES.map((service, idx) => (
            <Reveal key={service.id} delay={idx * 65}>
              <div
                data-snp-select={service.layerName}
                onClick={() => onNavigate("contact")}
                className="snp-service-card rounded-[16px]"
              >
                <div className="snp-service-media">
                  <ServiceVisual theme={service.visualTheme} />
                  <div className="snp-service-scrim" />
                </div>

                <div className="snp-service-content">
                  <h3 className="snp-service-title text-[20px] font-semibold tracking-[-0.03em]">
                    {service.title}
                  </h3>
                  <p className="snp-service-desc mt-2.5 text-[13px] leading-[1.5]">
                    {service.description}
                  </p>
                  <span className="snp-service-pill mt-5 inline-flex items-center rounded-full px-3.5 py-1.5 text-[12px] font-medium">
                    {service.timeline}
                  </span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. ENGINEERING WORKFLOW (Zig-Zag + Animated Pipeline Noodles) */}
      <section className="snapline-container py-10 lg:py-14">
        <Reveal>
          <div className="max-w-[600px] mb-10 lg:mb-12">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              How I take code to production
            </h2>
            <p className="mt-4 text-[16px] leading-[1.55] text-[#605f5f]">
              A clear engineering path from schema design to deployment, wired like a delivery
              pipeline.
            </p>
          </div>
        </Reveal>

        <div className="space-y-8 lg:space-y-0">
          {PROCESS_STEPS.map((step, idx) => (
            <React.Fragment key={step.num}>
              <Reveal delay={idx * 70}>
                <div
                  className={`flex ${step.align === "right" ? "lg:justify-end" : "lg:justify-start"}`}
                >
                  <div
                    data-snp-select={`# Step ${step.num} / ${step.phase}`}
                    className="grid w-full max-w-[740px] grid-cols-1 sm:grid-cols-2 overflow-hidden bg-white shadow-[0_12px_36px_-24px_rgba(0,0,0,0.2)]"
                  >
                    <div className="flex flex-col justify-between p-7 sm:p-8 min-h-[250px]">
                      <span className="text-[11px] font-medium tracking-[0.14em] text-[#8a8a8a]">
                        {step.num} / {step.phase}
                      </span>
                      <div className="mt-8">
                        <h3 className="text-[22px] font-semibold leading-[1.2] tracking-[-0.03em] text-[#0a0a0a]">
                          {step.title}
                        </h3>
                        <p className="mt-3 text-[14px] leading-[1.55] text-[#605f5f]">
                          {step.description}
                        </p>
                      </div>
                    </div>
                    <ProcessVisual theme={step.visualTheme} />
                  </div>
                </div>
              </Reveal>

              {idx < PROCESS_STEPS.length - 1 && (
                <PipelineNoodle
                  direction={step.align === "left" ? "ltr" : "rtl"}
                  label={step.triggerLabel}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* 6. ENGINEERING NOTES PREVIEW */}
      <section className="snapline-container py-10 lg:py-14">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8 lg:mb-10">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              Notes on code &amp; architecture
            </h2>
            <RadialButton variant="outline" onClick={() => onNavigate("journal")}>
              All notes
            </RadialButton>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {JOURNAL_ARTICLES.slice(0, 3).map((article, idx) => (
            <Reveal key={article.id} delay={idx * 70}>
              <article onClick={() => onNavigate("journal")} className="group cursor-pointer">
                <div
                  data-snp-select={`# Note / ${article.category}`}
                  className="aspect-[4/3] w-full overflow-hidden rounded-[14px]"
                >
                  <div
                    className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
                    style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                  >
                    <JournalVisual theme={article.visualTheme} />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2.5 text-[12px] text-[#8a8a8a]">
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-[#0a0a0a] border border-[#0a0a0a]/10">
                    {article.category}
                  </span>
                  <span>{article.date}</span>
                  <span>{article.readTime}</span>
                </div>
                <h3 className="mt-3 text-[20px] font-semibold leading-[1.25] tracking-[-0.03em] text-[#0a0a0a] group-hover:underline underline-offset-4">
                  {article.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-[14px] leading-[1.55] text-[#605f5f]">
                  {article.excerpt}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
