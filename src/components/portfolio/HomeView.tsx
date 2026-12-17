"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  DEV_ROLES_CYCLE,
  type JournalArticle,
  type ProcessStep,
  type ProjectItem,
  type ServiceItem,
  type PortfolioPage,
} from "./data";
import type {
  PortfolioExperience,
  PortfolioProfile,
  SectionCopy,
} from "./usePortfolioData";
import {
  RadialButton,
  Reveal,
  ScrollWordReveal,
  SmartGuides,
} from "./Primitives";
import { ProcessVisual, ServiceVisual } from "./Visuals";
import { NoteCoverMedia, PortraitMedia, ProjectCoverMedia } from "./Media";

interface HomeViewProps {
  profile: PortfolioProfile;
  sectionCopy: SectionCopy;
  projects: ProjectItem[];
  experiences: PortfolioExperience[];
  services: ServiceItem[];
  processSteps: ProcessStep[];
  notes: JournalArticle[];
  coreStack: string[];
  onNavigate: (page: PortfolioPage) => void;
  onNavigateHref?: (href: string) => void;
  onOpenProject: (project: ProjectItem) => void;
  onOpenNote: (note: JournalArticle) => void;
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
  sectionCopy,
  projects,
  experiences,
  services,
  processSteps,
  notes,
  coreStack,
  onNavigate,
  onNavigateHref,
  onOpenProject,
  onOpenNote,
}: HomeViewProps) {
  const typedRole = useTypewriter(profile.heroRoles);
  const displayName = profile.fullName.split(" ").slice(0, 2).join(" ");

  return (
    <div>
      {/* 1. HERO SECTION */}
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

            {/* Core Stack Strip (Clean Editorial Typography) */}
            <div className="mt-10 pt-5 border-t border-[#0a0a0a]/8">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8a8a]">
                Core tech stack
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
            <ResizableDevFrame
              photoUrl={profile.photoUrl}
              fullName={profile.fullName}
              role={profile.role}
            />
          </div>
        </div>
      </section>

      {/* 2. PROJECT */}
      <section className="portfolio-container py-10 lg:py-14">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8 lg:mb-10">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              Project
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
                  <span className="text-[13px] text-[#8a8a8a] pf-tabular">
                    {[project.category, project.year].filter(Boolean).join(", ")}
                  </span>
                </div>
                {project.summary && (
                  <p className="mt-1.5 text-[14px] leading-[1.5] text-[#605f5f]">
                    {project.summary}
                  </p>
                )}
                {project.stack.length > 0 && (
                  <p className="mt-2 text-[12px] text-[#8a8a8a]">
                    {project.stack.join(", ")}
                  </p>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3. ABOUT PREVIEW BAND (Bold Polaroid + Statement + Stacked Focus & CTA) */}
      <section className="portfolio-container py-8 lg:py-12">
        <Reveal>
          <div className="rounded-[24px] bg-[#ececec] px-7 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-16">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 lg:items-center">
              {/* Giant Tilted Subtle Acid-Lime Tinted Polaroid (editorial polaroid scale) */}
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
                    Main stack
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

      {/* 3B. EXPERIENCE & EDUCATION (Compact Editorial Timeline) */}
      {experiences.length > 0 && (
        <section className="portfolio-container py-10 lg:py-14">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6 mb-8 lg:mb-10">
              <div className="max-w-[600px]">
                <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
                  {sectionCopy.experienceTitle}
                </h2>
                {sectionCopy.experienceSubtitle && (
                  <p className="mt-4 text-[16px] leading-[1.55] text-[#605f5f]">
                    {sectionCopy.experienceSubtitle}
                  </p>
                )}
              </div>
              <RadialButton
                variant="outline"
                onClick={() =>
                  onNavigateHref ? onNavigateHref("/about#experience") : onNavigate("about")
                }
              >
                Full background
              </RadialButton>
            </div>
          </Reveal>

          <div className="divide-y divide-[#0a0a0a]/10 border-y border-[#0a0a0a]/10">
            {experiences.slice(0, 3).map((item, idx) => (
              <Reveal key={`${item.company}-${item.role}-${idx}`} delay={idx * 60}>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 py-7 items-baseline">
                  <div className="md:col-span-3 flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[12px] text-[#8a8a8a]">
                      {item.period}
                    </span>
                    {item.type && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#0a0a0a] border border-[#0a0a0a]/10">
                        {item.type === "work" ? "Experience" : "Education"}
                      </span>
                    )}
                  </div>
                  <div className="md:col-span-4">
                    <p className="text-[18px] font-semibold tracking-[-0.02em] text-[#0a0a0a]">
                      {item.role}
                    </p>
                    <p className="mt-0.5 text-[14px] text-[#605f5f]">{item.company}</p>
                  </div>
                  <p className="md:col-span-5 text-[14px] leading-[1.6] text-[#605f5f]">
                    {item.detail}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 4. AREAS OF FOCUS (4-Col Full-Bleed Hover) */}
      <section className="portfolio-container py-10 lg:py-14">
        <Reveal>
          <div className="max-w-[590px] mb-8 lg:mb-10">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              {sectionCopy.servicesTitle}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.55] text-[#605f5f]">
              {sectionCopy.servicesSubtitle}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {services.map((service, idx) => (
            <Reveal key={service.id} delay={idx * 65}>
              <div
                data-pf-select={service.layerName}
                onClick={() => onNavigate("work")}
                className="pf-service-card rounded-[16px]"
              >
                <div className="pf-service-media">
                  <ServiceVisual theme={service.visualTheme} />
                  <div className="pf-service-scrim" />
                </div>

                <div className="pf-service-content">
                  <h3 className="pf-service-title text-[20px] font-semibold tracking-[-0.03em]">
                    {service.title}
                  </h3>
                  <p className="pf-service-desc mt-2.5 text-[13px] leading-[1.5]">
                    {service.description}
                  </p>
                  {service.timeline && (
                    <span className="pf-service-pill mt-5 inline-flex items-center rounded-full px-3.5 py-1.5 text-[12px] font-medium">
                      {service.timeline}
                    </span>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. ENGINEERING WORKFLOW (Zig-Zag + Animated Pipeline Noodles) */}
      <section className="portfolio-container py-10 lg:py-14">
        <Reveal>
          <div className="max-w-[600px] mb-10 lg:mb-12">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              {sectionCopy.processTitle}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.55] text-[#605f5f]">
              {sectionCopy.processSubtitle}
            </p>
          </div>
        </Reveal>

        <div className="space-y-8 lg:space-y-0">
          {processSteps.map((step, idx) => (
            <React.Fragment key={step.id || `${step.num}-${idx}`}>
              <Reveal delay={idx * 70}>
                <div
                  className={`flex ${step.align === "right" ? "lg:justify-end" : "lg:justify-start"}`}
                >
                  <div
                    data-pf-select={`# Step ${step.num} / ${step.phase}`}
                    className="grid w-full max-w-[740px] grid-cols-1 sm:grid-cols-2 overflow-hidden bg-white shadow-[0_12px_36px_-24px_rgba(0,0,0,0.2)]"
                  >
                    <div className="flex flex-col justify-between p-7 sm:p-8 min-h-[250px]">
                      <span className="text-[11px] font-medium tracking-[0.14em] text-[#8a8a8a]">
                        {[step.num, step.phase].filter(Boolean).join(" / ")}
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

              {idx < processSteps.length - 1 && (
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
      <section className="portfolio-container py-10 lg:py-14">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8 lg:mb-10">
            <h2 className="text-[36px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#0a0a0a]">
              {sectionCopy.notesTitle}
            </h2>
            <RadialButton variant="outline" onClick={() => onNavigate("journal")}>
              All notes
            </RadialButton>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {notes.slice(0, 3).map((article, idx) => (
            <Reveal key={article.id} delay={idx * 70}>
              <article onClick={() => onOpenNote(article)} className="group cursor-pointer">
                <div
                  data-pf-select={`# Note / ${article.category}`}
                  className="aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-[#ececec]"
                >
                  <div
                    className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
                    style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                  >
                    <NoteCoverMedia article={article} />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2.5 text-[12px] text-[#8a8a8a]">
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
                  <p className="mt-2 line-clamp-2 text-[14px] leading-[1.55] text-[#605f5f]">
                    {article.excerpt}
                  </p>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
