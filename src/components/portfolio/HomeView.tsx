"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  DEV_ROLES_CYCLE,
  type JournalArticle,
  type ProjectItem,
  type PortfolioPage,
} from "./data";
import type {
  PortfolioExperience,
  PortfolioLoadStatus,
  PortfolioProfile,
  SectionCopy,
} from "./usePortfolioData";
import { getNoteHref, getProjectHref } from "./routes";
import {
  RadialButton,
  RadialLink,
  Reveal,
  ScrollWordReveal,
  SmartGuides,
} from "./Primitives";
import { NoteCoverMedia, PortraitMedia, ProjectCoverMedia } from "./Media";

interface HomeViewProps {
  profile: PortfolioProfile;
  sectionCopy: SectionCopy;
  projects: ProjectItem[];
  experiences: PortfolioExperience[];
  notes: JournalArticle[];
  coreStack: string[];
  status?: PortfolioLoadStatus;
  error?: string | null;
  onNavigate: (page: PortfolioPage) => void;
}

function useTypewriter(words: string[]) {
  const safeWords = words.length > 0 ? words : DEV_ROLES_CYCLE;
  const [wordIdx, setWordIdx] = useState(0);
  const [charCount, setCharCount] = useState(safeWords[0].length);
  const [deleting, setDeleting] = useState(false);

  const safeIdx = wordIdx % safeWords.length;
  const current = safeWords[safeIdx] || DEV_ROLES_CYCLE[0];
  const clampedCount = Math.min(charCount, current.length);

  useEffect(() => {
    let delay = deleting ? 42 : 72;

    if (!deleting && clampedCount === current.length) {
      delay = 2200;
    } else if (deleting && clampedCount === 0) {
      delay = 340;
    }

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (clampedCount < current.length) {
          setCharCount(clampedCount + 1);
        } else {
          setDeleting(true);
        }
      } else {
        if (clampedCount > 0) {
          setCharCount(clampedCount - 1);
        } else {
          setDeleting(false);
          setWordIdx((i) => (i + 1) % safeWords.length);
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [safeWords.length, current, clampedCount, deleting]);

  return current.slice(0, clampedCount);
}

function getFrameFilename(photoUrl: string, isFallback: boolean): string {
  if (isFallback || !photoUrl.trim()) return "portrait.placeholder";
  const clean = photoUrl.split("?")[0].split("#")[0];
  const segment = clean.split("/").filter(Boolean).pop();
  return segment || "portrait.jpg";
}

const DEFAULT_FRAME_SIZE = { w: 460, h: 575 };

/* ==========================================================================
   Interactive Resizable Developer Viewport Frame (<DeveloperFrame />)
   ========================================================================== */
function ResizableDevFrame({
  photoUrl,
  fullName,
  role,
}: {
  photoUrl: string;
  fullName: string;
  role: string;
}) {
  const [size, setSize] = useState(DEFAULT_FRAME_SIZE);
  const [isDragging, setIsDragging] = useState(false);
  const [isFallback, setIsFallback] = useState(!photoUrl.trim());
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startW: number;
    startH: number;
    dxSign: number;
    dySign: number;
  } | null>(null);

  const frameFilename = getFrameFilename(photoUrl, isFallback);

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
    const nextW = Math.max(280, Math.min(560, Math.round(startW + (e.clientX - startX) * dxSign)));
    const nextH = Math.max(340, Math.min(660, Math.round(startH + (e.clientY - startY) * dySign)));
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
    <div className="relative flex flex-col items-center lg:items-end justify-center pt-6 pb-9">
      <div
        className="relative max-w-full select-none"
        style={{
          width: `min(100%, ${size.w}px)`,
          height: `min(${size.h}px, 125vw)`,
          transition: isDragging
            ? "none"
            : "width 0.35s cubic-bezier(0.16,1,0.3,1), height 0.35s cubic-bezier(0.16,1,0.3,1)",
        }}
        onDoubleClick={() => setSize(DEFAULT_FRAME_SIZE)}
      >
        {/* Top-left Frame label */}
        <div className="absolute -top-6 left-0 flex items-center gap-1.5 text-[11px] font-medium text-[#605f5f]">
          <span className="text-[#8a8a8a]">#</span>
          <span>{frameFilename}</span>
        </div>

        {/* Bounding Box Frame */}
        <div
          className="relative h-full w-full overflow-hidden border-[1.5px] border-[#0a0a0a] bg-[#dcdcdc]"
          style={{
            backgroundColor: isDragging ? "rgba(214,255,63,0.12)" : undefined,
          }}
        >
          <PortraitMedia
            photoUrl={photoUrl}
            fullName={fullName}
            role={role}
            variant="frame"
            draggable={false}
            className="h-full w-full object-cover object-top"
            onFallbackChange={setIsFallback}
          />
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
          <span className="pf-tabular rounded-[5px] bg-[#d6ff3f] px-2.5 py-1 text-[11px] font-semibold text-[#0a0a0a] shadow-sm">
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
   Main Developer Home View
   Order: Hero -> Selected projects -> About Me -> Experience -> Engineering notes (if ready) -> Footer
   ========================================================================== */
export function HomeView({
  profile,
  sectionCopy,
  projects,
  experiences,
  notes,
  coreStack,
  status = "ready",
  error = null,
  onNavigate,
}: HomeViewProps) {
  const typedRole = useTypewriter(profile.heroRoles);
  const displayName = profile.fullName.split(" ").slice(0, 2).join(" ");

  const workExperiences = experiences.filter((item) => item.type === "work");
  const featuredNotes = notes.filter((article) => article.featured).slice(0, 2);
  const aboutSummary = profile.aboutStatement || profile.aboutBioParagraphs[0] || "";

  return (
    <div>
      {/* 1. HERO SECTION (Typewriter, copy, CTAs, portrait untouched; only Core tech stack follows CMS strictly) */}
      <section className="portfolio-container pf-hero pt-3 pb-6 lg:pt-2 lg:pb-6">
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
                <span className="pf-caret" aria-hidden="true" />
              </span>
            </h1>

            {/* Intro */}
            <div className="relative mt-6 max-w-[510px]">
              <p className="text-[16px] leading-[1.58] text-[#605f5f]">
                {profile.heroIntro}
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

            {/* Core Stack Strip (CMS-driven active skills with show_in_hero enabled; hidden completely when empty) */}
            {coreStack.length > 0 && (
              <div className="mt-10 pt-5 border-t border-[#0a0a0a]/8 max-w-full">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#595959]">
                  Core tech stack
                </p>
                <div className="mt-3.5 flex max-w-full flex-wrap items-center gap-x-5 gap-y-2.5 sm:gap-x-7 text-[15px] font-semibold tracking-[-0.025em] text-[#525252]">
                  {coreStack.map((tech) => (
                    <span key={tech} className="break-words">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Resizable Developer Frame */}
          <div className="lg:col-span-5">
            <ResizableDevFrame
              photoUrl={profile.photoUrl}
              fullName={profile.fullName}
              role={profile.role}
            />
          </div>
        </div>
      </section>

      {/* Data Load Error Notice */}
      {status === "error" && (
        <section className="portfolio-container py-6" role="alert">
          <div className="rounded-[16px] border border-[#b42b2b]/25 bg-white px-6 py-5 text-[14px] text-[#8f2020]">
            {error || "Portfolio content could not be loaded right now. Please try again later."}
          </div>
        </section>
      )}

      {/* 2. SELECTED PROJECTS */}
      <section className="portfolio-container py-10 lg:py-14">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8 lg:mb-10">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              Selected projects
            </h2>
            <RadialLink variant="outline" href="/projects">
              All projects
            </RadialLink>
          </div>
        </Reveal>

        {status === "loading" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-7 gap-y-10" aria-busy="true">
            {[0, 1].map((slot) => (
              <div key={slot} className="space-y-4">
                <div className="aspect-[4/3] w-full rounded-[16px] bg-[#e6e6e4] animate-pulse" />
                <div className="h-6 w-2/3 rounded bg-[#e6e6e4] animate-pulse" />
                <div className="h-4 w-full rounded bg-[#e6e6e4] animate-pulse" />
              </div>
            ))}
          </div>
        ) : status === "error" ? (
          <p className="text-[15px] text-[#595959]">
            Projects are temporarily unavailable.
          </p>
        ) : projects.length === 0 ? (
          <p className="text-[15px] text-[#595959]">
            No published projects yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-7 gap-y-10">
            {projects.slice(0, 4).map((project, idx) => (
              <Reveal key={project.id} delay={idx * 70}>
                <article className="group">
                  <Link
                    href={getProjectHref(project)}
                    className="block no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a0a0a] rounded-[16px]"
                  >
                    <div
                      data-pf-select={`# Project / ${project.title}`}
                      className="aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-[#ececec]"
                    >
                      <div
                        className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
                        style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                      >
                        <ProjectCoverMedia project={project} />
                      </div>
                    </div>
                    <div className="mt-4 flex items-baseline justify-between gap-4">
                      <h3 className="text-[20px] font-semibold tracking-[-0.03em] text-[#0a0a0a] group-hover:underline underline-offset-4">
                        {project.title}
                      </h3>
                      <span className="text-[13px] text-[#595959] pf-tabular shrink-0">
                        {[project.category, project.year].filter(Boolean).join(", ")}
                      </span>
                    </div>
                    {project.summary && (
                      <p className="mt-1.5 text-[14px] leading-[1.5] text-[#525252]">
                        {project.summary}
                      </p>
                    )}
                    {project.stack.length > 0 && (
                      <p className="mt-2 text-[12px] text-[#595959]">
                        {project.stack.join(", ")}
                      </p>
                    )}
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 3. ABOUT ME (Concise bio without duplicated Main stack) */}
      {aboutSummary && (
        <section className="portfolio-container py-8 lg:py-12">
          <Reveal>
            <div className="rounded-[24px] bg-[#ececec] px-7 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-16">
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 lg:items-center">
                {/* Polaroid Portrait */}
                <div className="lg:col-span-5 flex justify-center">
                  <div
                    data-pf-select={`# Polaroid / ${profile.firstName}`}
                    className="group w-full max-w-[420px] xl:max-w-[470px] bg-white p-4 pb-6 sm:p-5 sm:pb-8 shadow-[0_36px_70px_-28px_rgba(0,0,0,0.42)] -rotate-[2.5deg] hover:rotate-0 transition-transform duration-700"
                    style={{ transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)" }}
                  >
                    <div className="relative aspect-[4/4.7] w-full overflow-hidden bg-[#dcdcdc]">
                      <PortraitMedia
                        photoUrl={profile.photoUrl}
                        fullName={profile.fullName}
                        role={profile.role}
                        variant="polaroid"
                        className="h-full w-full object-cover object-top scale-110"
                      />
                    </div>
                    <div className="mt-5">
                      <p className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.03em] text-[#0a0a0a]">
                        {profile.fullName}
                      </p>
                      {profile.role && (
                        <p className="mt-0.5 text-[13px] text-[#595959]">{profile.role}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Concise Bio Statement & CTA */}
                <div className="lg:col-span-7">
                  <h2 className="mb-4 text-[11px] font-medium uppercase tracking-[0.12em] text-[#595959]">
                    {profile.aboutHeading}
                  </h2>
                  <ScrollWordReveal text={aboutSummary} />

                  <div className="mt-8">
                    <RadialLink variant="solid" href="/about">
                      More about me
                    </RadialLink>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* 4. EXPERIENCE (Work experience highlight; education lives on /about#experience) */}
      {workExperiences.length > 0 && (
        <section className="portfolio-container py-10 lg:py-14">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6 mb-8 lg:mb-10">
              <div className="max-w-[600px]">
                <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
                  Experience
                </h2>
                {sectionCopy.experienceSubtitle && (
                  <p className="mt-4 text-[16px] leading-[1.55] text-[#525252]">
                    {sectionCopy.experienceSubtitle}
                  </p>
                )}
              </div>
              <RadialLink variant="outline" href="/about#experience">
                View experience &amp; education
              </RadialLink>
            </div>
          </Reveal>

          <div className="divide-y divide-[#0a0a0a]/10 border-y border-[#0a0a0a]/10">
            {workExperiences.map((item, idx) => (
              <Reveal key={`${item.company}-${item.role}-${idx}`} delay={idx * 60}>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 py-7 items-baseline">
                  <div className="md:col-span-3 flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[12px] text-[#595959]">
                      {item.period}
                    </span>
                  </div>
                  <div className="md:col-span-4">
                    <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#0a0a0a]">
                      {item.role}
                    </h3>
                    <p className="mt-0.5 text-[14px] text-[#525252]">{item.company}</p>
                  </div>
                  <p className="md:col-span-5 text-[14px] leading-[1.6] text-[#525252]">
                    {item.detail}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 5. ENGINEERING NOTES PREVIEW (Editorial selection: 1-2 featured notes only; hidden if none ready) */}
      {featuredNotes.length > 0 && (
        <section className="portfolio-container py-10 lg:py-14">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6 mb-8 lg:mb-10">
              <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
                {sectionCopy.notesTitle}
              </h2>
              <RadialLink variant="outline" href="/notes">
                All notes
              </RadialLink>
            </div>
          </Reveal>

          <div
            className={`grid grid-cols-1 gap-7 ${
              featuredNotes.length === 1 ? "md:grid-cols-1 max-w-[760px]" : "md:grid-cols-2"
            }`}
          >
            {featuredNotes.map((article, idx) => (
              <Reveal key={article.id} delay={idx * 70}>
                <article className="group">
                  <Link
                    href={getNoteHref(article)}
                    className="block no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a0a0a] rounded-[14px]"
                  >
                    <div
                      data-pf-select={`# Note / ${article.category}`}
                      className="aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-[#ececec]"
                    >
                      <div
                        className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
                        style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                      >
                        <NoteCoverMedia article={article} />
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5 text-[12px] text-[#595959]">
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-[#0a0a0a] border border-[#0a0a0a]/10">
                        {article.category}
                      </span>
                      {article.date && <span>{article.date}</span>}
                      {article.readTime && <span>{article.readTime}</span>}
                    </div>
                    <h3 className="mt-3 text-[20px] font-semibold leading-[1.25] tracking-[-0.03em] text-[#0a0a0a] group-hover:underline underline-offset-4">
                      {article.title}
                    </h3>
                    {article.excerpt && (
                      <p className="mt-2 line-clamp-2 text-[14px] leading-[1.55] text-[#525252]">
                        {article.excerpt}
                      </p>
                    )}
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
