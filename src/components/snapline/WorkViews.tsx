"use client";

import React, { useMemo, useState } from "react";
import type { ProjectItem, SnaplinePage } from "./data";
import { RadialButton, Reveal, SmartGuides } from "./Primitives";
import { ProjectVisual } from "./Visuals";

function ProjectMedia({ project }: { project: ProjectItem }) {
  if (project.imageUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={project.imageUrl}
        alt={project.title}
        className="h-full w-full object-cover"
      />
    );
  }
  return <ProjectVisual type={project.visualType} />;
}

/* ==========================================================================
   Projects Page (/work) - Dev Category Filters + Grid/List Toggle + Preview
   ========================================================================== */
export function WorkView({
  projects,
  onOpenProject,
}: {
  projects: ProjectItem[];
  onOpenProject: (p: ProjectItem) => void;
}) {
  const [category, setCategory] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const counts: Record<string, number> = { All: projects.length };
    for (const p of projects) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return ["All", "Mobile", "Full-Stack", "Frontend", "Backend / API"]
      .map((name) => ({
        name,
        count: counts[name] || 0,
      }))
      .filter((c) => c.name === "All" || c.count > 0);
  }, [projects]);

  const filtered = useMemo(() => {
    if (category === "All") return projects;
    return projects.filter((p) => p.category === category);
  }, [category, projects]);

  return (
    <section className="snapline-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      <Reveal>
        <div className="max-w-[820px]">
          <h1 className="text-[52px] sm:text-[84px] xl:text-[112px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
            <SmartGuides>
              All projects
              <sup className="ml-2 align-top text-[22px] sm:text-[30px] font-medium tracking-normal text-[#8a8a8a] snp-tabular">
                {String(projects.length).padStart(2, "0")}
              </sup>
            </SmartGuides>
          </h1>
          <p className="mt-7 max-w-[540px] text-[16px] leading-[1.58] text-[#605f5f]">
            Production mobile apps, full-stack web dashboards, UI libraries, and hardened REST APIs
            built with clean architecture and measurable latency budgets.
          </p>
        </div>
      </Reveal>

      {/* Filter Chips + Animated Grid | List Toggle */}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[#0a0a0a]/10">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = category === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setCategory(cat.name)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium transition-colors duration-300"
                style={{
                  backgroundColor: active ? "#0a0a0a" : "#ffffff",
                  color: active ? "#ffffff" : "#0a0a0a",
                  border: active ? "1px solid #0a0a0a" : "1px solid rgba(10,10,10,0.1)",
                }}
              >
                <span>{cat.name}</span>
                <span className="snp-tabular opacity-50">{cat.count}</span>
              </button>
            );
          })}
        </div>

        <div
          className="relative inline-grid grid-cols-2 rounded-full bg-white p-1"
          style={{ border: "1px solid rgba(10,10,10,0.1)", width: "126px" }}
        >
          <span
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#0a0a0a]"
            style={{
              transform: viewMode === "list" ? "translateX(100%)" : "translateX(0%)",
              transition: "transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)",
            }}
          />
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className="relative z-10 cursor-pointer py-1.5 text-[13px] font-medium transition-colors duration-300"
            style={{ color: viewMode === "grid" ? "#ffffff" : "#0a0a0a" }}
          >
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className="relative z-10 cursor-pointer py-1.5 text-[13px] font-medium transition-colors duration-300"
            style={{ color: viewMode === "list" ? "#ffffff" : "#0a0a0a" }}
          >
            List
          </button>
        </div>
      </div>

      {/* GRID VIEW */}
      {viewMode === "grid" ? (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12">
          {filtered.map((project, idx) => (
            <Reveal key={project.id} delay={idx * 55}>
              <article onClick={() => onOpenProject(project)} className="group cursor-pointer">
                <div
                  data-snp-select={`# Project / ${project.title}`}
                  className="aspect-[4/3] w-full overflow-hidden rounded-[16px]"
                >
                  <div
                    className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
                    style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                  >
                    <ProjectMedia project={project} />
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <h2 className="text-[20px] font-semibold tracking-[-0.03em] text-[#0a0a0a] group-hover:underline underline-offset-4">
                    {project.title}
                  </h2>
                  <span className="text-[13px] text-[#8a8a8a] snp-tabular">
                    {project.category}, {project.year}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] text-[#605f5f]">{project.summary}</p>
                <p className="mt-2 text-[12px] text-[#8a8a8a]">
                  {project.stack.join(", ")}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      ) : (
        /* LIST VIEW — Hover pops centered floating thumbnail + nudges title + dims siblings */
        <div
          className="mt-4 divide-y divide-[#0a0a0a]/10 border-b border-[#0a0a0a]/10"
          onMouseLeave={() => setHoveredRowId(null)}
        >
          {filtered.map((project) => {
            const isHovered = hoveredRowId === project.id;
            const isDimmed = hoveredRowId !== null && !isHovered;

            return (
              <div
                key={project.id}
                onMouseEnter={() => setHoveredRowId(project.id)}
                onClick={() => onOpenProject(project)}
                className="relative flex cursor-pointer items-center justify-between gap-4 py-8 sm:py-10 transition-opacity duration-400"
                style={{ opacity: isDimmed ? 0.28 : 1 }}
              >
                <div className="flex items-baseline gap-5 sm:gap-10">
                  <span className="snp-tabular text-[13px] font-medium text-[#8a8a8a]">
                    {project.num}
                  </span>
                  <div>
                    <h2
                      className="text-[30px] sm:text-[48px] font-semibold leading-none tracking-[-0.045em] text-[#0a0a0a] transition-transform duration-500"
                      style={{
                        transform: isHovered ? "translateX(18px)" : "translateX(0px)",
                        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
                      }}
                    >
                      {project.title}
                    </h2>
                    <p className="mt-2 text-[12px] text-[#8a8a8a]">
                      {project.stack.join(", ")}
                    </p>
                  </div>
                </div>

                {/* Centered Floating Cover Preview on Hover */}
                <div
                  className="pointer-events-none hidden md:block absolute left-1/2 top-1/2 z-30 h-[210px] w-[300px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[18px] shadow-[0_32px_64px_-22px_rgba(0,0,0,0.45)]"
                  style={{
                    opacity: isHovered ? 1 : 0,
                    transform: isHovered
                      ? "translate(-50%, -50%) scale(1) rotate(-1deg)"
                      : "translate(-50%, -44%) scale(0.92) rotate(1deg)",
                    transition:
                      "opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1), transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1)",
                  }}
                >
                  <ProjectMedia project={project} />
                </div>

                <div className="flex items-center gap-6 sm:gap-10">
                  <span className="hidden lg:inline font-mono text-[12px] text-[#605f5f]">
                    {project.impact}
                  </span>
                  <span className="snp-tabular font-mono text-[13px] text-[#8a8a8a]">
                    {project.year}
                  </span>
                  <span
                    className="text-[20px] text-[#0a0a0a] transition-all duration-400"
                    style={{
                      opacity: isHovered ? 1 : 0.25,
                      transform: isHovered ? "translate(3px, -3px)" : "translate(0, 0)",
                    }}
                  >
                    ↗
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ==========================================================================
   Engineering Case Study Detail View
   ========================================================================== */
export function CaseStudyView({
  project,
  projects,
  onNavigate,
  onOpenProject,
}: {
  project: ProjectItem;
  projects: ProjectItem[];
  onNavigate: (p: SnaplinePage) => void;
  onOpenProject: (p: ProjectItem) => void;
}) {
  const [copied, setCopied] = useState(false);
  const currentIndex = Math.max(0, projects.findIndex((p) => p.id === project.id));
  const nextProject = projects[(currentIndex + 1) % projects.length] || project;

  const copyCode = () => {
    if (!project.codeSnippet) return;
    navigator.clipboard?.writeText(project.codeSnippet.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="snapline-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      <button
        type="button"
        onClick={() => onNavigate("work")}
        className="inline-flex cursor-pointer items-center gap-2 text-[14px] font-medium text-[#605f5f] hover:text-[#0a0a0a] transition-colors"
      >
        <span>←</span>
        <span>All projects</span>
      </button>

      {/* Hero Title */}
      <Reveal>
        <div className="mt-8">
          <h1 className="text-[50px] sm:text-[84px] xl:text-[112px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
            <SmartGuides wideHorizontal>{project.title}</SmartGuides>
          </h1>
          <p className="mt-7 max-w-[680px] text-[18px] sm:text-[21px] leading-[1.45] tracking-[-0.02em] text-[#605f5f]">
            {project.tagline}
          </p>
        </div>
      </Reveal>

      {/* 5-Column Engineering Spec Strip */}
      <div className="mt-12 grid grid-cols-2 sm:grid-cols-5 gap-6 border-t border-[#0a0a0a]/10 pt-6">
        {[
          { label: "ROLE", val: project.role },
          { label: "STACK", val: project.stack.slice(0, 3).join(", ") },
          { label: "ARCHITECTURE", val: project.architecture },
          { label: "YEAR", val: project.year },
          { label: "IMPACT", val: project.impact },
        ].map((meta) => (
          <div key={meta.label}>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8a8a]">
              {meta.label}
            </p>
            <p className="mt-1.5 text-[14px] font-medium text-[#0a0a0a]">{meta.val}</p>
          </div>
        ))}
      </div>

      {/* Hero Visual */}
      <Reveal>
        <div
          data-snp-select={`# Case Study / ${project.title}`}
          className="mt-12 aspect-[16/9] w-full overflow-hidden rounded-[20px]"
        >
          <ProjectMedia project={project} />
        </div>
      </Reveal>

      {/* Two-Column Engineering Breakdown */}
      <div className="mt-20 space-y-16">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[#0a0a0a]/10 pt-10">
            <div className="lg:col-span-4">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
                Overview
              </p>
            </div>
            <div className="lg:col-span-8">
              <p className="text-[24px] sm:text-[32px] font-medium leading-[1.24] tracking-[-0.03em] text-[#0a0a0a]">
                {project.overview}
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[#0a0a0a]/10 pt-10">
            <div className="lg:col-span-4">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
                The Challenge
              </p>
            </div>
            <div className="lg:col-span-8 max-w-[680px]">
              <p className="text-[16px] leading-[1.65] text-[#605f5f]">{project.challenge}</p>
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[#0a0a0a]/10 pt-10">
            <div className="lg:col-span-4">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
                The Approach
              </p>
            </div>
            <div className="lg:col-span-8">
              <p className="max-w-[680px] text-[16px] leading-[1.65] text-[#605f5f]">
                {project.approach}
              </p>

              {/* Dark Code Implementation Block (when provided) */}
              {project.codeSnippet && (
                <div
                  data-snp-select={`# Code / ${project.codeSnippet.filename}`}
                  className="mt-8 overflow-hidden rounded-[16px] bg-[#0a0a0a] text-[#f4f4f4] border border-white/10"
                >
                  <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
                    <span className="font-mono text-[12px] text-[#9a9a9a]">
                      {project.codeSnippet.filename}
                    </span>
                    <button
                      type="button"
                      onClick={copyCode}
                      className="cursor-pointer rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-[#d6ff3f] hover:bg-white/20 transition-colors"
                    >
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-[1.65] text-[#e6e6e6]">
                    <code>{project.codeSnippet.code}</code>
                  </pre>
                </div>
              )}
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[#0a0a0a]/10 pt-10">
            <div className="lg:col-span-4">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
                The Result
              </p>
            </div>
            <div className="lg:col-span-8">
              <p className="max-w-[680px] text-[16px] leading-[1.65] text-[#605f5f]">
                {project.result}
              </p>

              <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-5">
                {project.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-[16px] bg-white p-6 border border-[#0a0a0a]/8"
                  >
                    <p className="snp-tabular text-[38px] font-semibold tracking-[-0.04em] text-[#0a0a0a]">
                      {m.value}
                    </p>
                    <p className="mt-1.5 text-[13px] text-[#605f5f]">{m.label}</p>
                  </div>
                ))}
              </div>

              {project.quote && (
                <blockquote className="mt-10 rounded-[18px] bg-[#ececec] p-7">
                  <p className="text-[20px] font-medium leading-[1.4] tracking-[-0.02em] text-[#0a0a0a]">
                    “{project.quote.text}”
                  </p>
                  <footer className="mt-4 text-[13px] text-[#605f5f]">
                    <strong className="font-semibold text-[#0a0a0a]">{project.quote.author}</strong>,{" "}
                    {project.quote.role}
                  </footer>
                </blockquote>
              )}
            </div>
          </div>
        </Reveal>
      </div>

      {/* Dark Next Repository Banner */}
      <Reveal>
        <div
          onClick={() => {
            onOpenProject(nextProject);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="snp-next-card mt-24 flex cursor-pointer flex-col sm:flex-row items-start sm:items-center justify-between gap-8 overflow-hidden rounded-[24px] bg-[#0a0a0a] p-8 sm:p-12"
        >
          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#d6ff3f]">
              Next Project
            </span>
            <h2 className="snp-next-title mt-3 text-[44px] sm:text-[68px] font-semibold leading-none tracking-[-0.055em]">
              {nextProject.title}
            </h2>
            <p className="mt-4 text-[14px] text-[#9a9a9a]">
              {nextProject.stack.join(", ")}, {nextProject.year}
            </p>
          </div>

          <div className="snp-next-thumb h-[150px] w-full sm:w-[230px] shrink-0 overflow-hidden rounded-[16px] rotate-3 border border-white/15">
            <ProjectMedia project={nextProject} />
          </div>
        </div>
      </Reveal>

      <div className="mt-10 flex justify-center">
        <RadialButton variant="outline" onClick={() => onNavigate("contact")}>
          Discuss a similar build
        </RadialButton>
      </div>
    </article>
  );
}
