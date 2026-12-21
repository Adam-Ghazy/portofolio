"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { ProjectItem } from "./data";
import type { PortfolioLoadStatus, SectionCopy } from "./usePortfolioData";
import { getProjectHref } from "./routes";
import { RadialLink, Reveal, SmartGuides } from "./Primitives";
import { GalleryMediaAsset, ProjectCoverMedia, isVideoUrl } from "./Media";
import { ImageViewer } from "./ImageViewer";

/**
 * Validates that a project URL points to a specific, verifiable destination
 * (rejecting generic store/platform root pages like https://play.google.com)
 * and chooses an accurate CTA label matching the destination.
 */
export function resolveVerifiedProjectCta(
  rawUrl?: string
): { href: string; label: string } | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const pathname = parsed.pathname.replace(/\/+$/, "");

  // Google Play Store requires a specific app details path with an id parameter
  if (host === "play.google.com") {
    const appId = parsed.searchParams.get("id")?.trim();
    if (pathname === "/store/apps/details" && appId) {
      return { href: parsed.toString(), label: "View on Google Play" };
    }
    return null;
  }

  // Apple App Store requires a specific app path
  if (host === "apps.apple.com") {
    if (pathname.split("/").filter(Boolean).length >= 2) {
      return { href: parsed.toString(), label: "View on App Store" };
    }
    return null;
  }

  // Source repositories require at least /owner/repo
  if (host === "github.com" || host === "gitlab.com" || host === "bitbucket.org") {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length >= 2) {
      return { href: parsed.toString(), label: "View source" };
    }
    return null;
  }

  return { href: parsed.toString(), label: "Visit live app" };
}

/* ==========================================================================
   Projects Page (/projects) - Category Filters + Grid/List Toggle
   ========================================================================== */
export function WorkView({
  projects,
  sectionCopy,
  status = "ready",
  error = null,
}: {
  projects: ProjectItem[];
  sectionCopy: SectionCopy;
  status?: PortfolioLoadStatus;
  error?: string | null;
}) {
  const [category, setCategory] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const counts: Record<string, number> = { All: projects.length };
    for (const p of projects) {
      if (p.category) {
        counts[p.category] = (counts[p.category] || 0) + 1;
      }
    }
    const preferred = ["All", "Mobile", "Full-Stack", "Frontend", "Backend / API"];
    const extras = Object.keys(counts).filter((name) => !preferred.includes(name));
    return [...preferred, ...extras]
      .map((name) => ({
        name,
        count: counts[name] || 0,
      }))
      .filter((c) => c.name === "All" || c.count > 0);
  }, [projects]);

  const activeCategory = categories.some((c) => c.name === category) ? category : "All";

  const filtered = useMemo(() => {
    if (activeCategory === "All") return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [activeCategory, projects]);

  return (
    <section className="portfolio-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      <Reveal>
        <div className="max-w-[820px]">
          <h1 className="text-[52px] sm:text-[84px] xl:text-[112px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
            <SmartGuides>
              {sectionCopy.projectsTitle}
              <sup className="ml-2 align-top text-[22px] sm:text-[30px] font-medium tracking-normal text-[#595959] pf-tabular">
                {String(projects.length).padStart(2, "0")}
              </sup>
            </SmartGuides>
          </h1>
          {sectionCopy.projectsSubtitle && (
            <p className="mt-7 max-w-[540px] text-[16px] leading-[1.58] text-[#525252]">
              {sectionCopy.projectsSubtitle}
            </p>
          )}
        </div>
      </Reveal>

      {status === "error" ? (
        <div
          role="alert"
          className="mt-12 rounded-[16px] border border-[#b42b2b]/25 bg-white px-6 py-5 text-[14px] text-[#8f2020]"
        >
          {error || "Projects could not be loaded right now. Please try again later."}
        </div>
      ) : status === "loading" ? (
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12" aria-busy="true">
          {[0, 1].map((slot) => (
            <div key={slot} className="space-y-4">
              <div className="aspect-[4/3] w-full rounded-[16px] bg-[#e6e6e4] animate-pulse" />
              <div className="h-6 w-2/3 rounded bg-[#e6e6e4] animate-pulse" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <p className="mt-12 text-[16px] text-[#595959]">No projects published yet.</p>
      ) : (
        <>
          {/* Filter Chips + Animated Grid | List Toggle */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[#0a0a0a]/10">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects by category">
              {categories.map((cat) => {
                const active = activeCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(cat.name)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium transition-colors duration-300"
                    style={{
                      backgroundColor: active ? "#0a0a0a" : "#ffffff",
                      color: active ? "#ffffff" : "#0a0a0a",
                      border: active ? "1px solid #0a0a0a" : "1px solid rgba(10,10,10,0.1)",
                    }}
                  >
                    <span>{cat.name}</span>
                    <span className="pf-tabular opacity-70">{cat.count}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="relative inline-grid grid-cols-2 rounded-full bg-white p-1"
              style={{ border: "1px solid rgba(10,10,10,0.1)", width: "126px" }}
              role="group"
              aria-label="Project layout view"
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
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className="relative z-10 cursor-pointer py-1.5 text-[13px] font-medium transition-colors duration-300"
                style={{ color: viewMode === "grid" ? "#ffffff" : "#0a0a0a" }}
              >
                Grid
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "list"}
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
                  <article className="group">
                    <Link
                      href={getProjectHref(project)}
                      className="block no-underline rounded-[16px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a0a0a]"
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
                        <h2 className="text-[20px] font-semibold tracking-[-0.03em] text-[#0a0a0a] group-hover:underline underline-offset-4">
                          {project.title}
                        </h2>
                        <span className="text-[13px] text-[#595959] pf-tabular shrink-0">
                          {[project.category, project.year].filter(Boolean).join(", ")}
                        </span>
                      </div>
                      {project.summary && (
                        <p className="mt-1.5 text-[14px] text-[#525252]">{project.summary}</p>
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
          ) : (
            /* LIST VIEW */
            <div
              className="mt-4 divide-y divide-[#0a0a0a]/10 border-b border-[#0a0a0a]/10"
              onMouseLeave={() => setHoveredRowId(null)}
            >
              {filtered.map((project) => {
                const isHovered = hoveredRowId === project.id;
                const isDimmed = hoveredRowId !== null && !isHovered;

                return (
                  <Link
                    key={project.id}
                    href={getProjectHref(project)}
                    onMouseEnter={() => setHoveredRowId(project.id)}
                    onFocus={() => setHoveredRowId(project.id)}
                    onBlur={() => setHoveredRowId(null)}
                    className="relative flex cursor-pointer items-center justify-between gap-4 py-8 sm:py-10 no-underline transition-opacity duration-400"
                    style={{ opacity: isDimmed ? 0.35 : 1 }}
                  >
                    <div className="flex items-baseline gap-5 sm:gap-10">
                      <span className="pf-tabular text-[13px] font-medium text-[#595959]">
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
                        {project.stack.length > 0 && (
                          <p className="mt-2 text-[12px] text-[#595959]">
                            {project.stack.join(", ")}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Centered Floating Cover Preview on Hover */}
                    <div
                      aria-hidden="true"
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
                      <ProjectCoverMedia project={project} />
                    </div>

                    <div className="flex items-center gap-6 sm:gap-10">
                      {project.impact && (
                        <span className="hidden lg:inline font-mono text-[12px] text-[#525252]">
                          {project.impact}
                        </span>
                      )}
                      {project.year && (
                        <span className="pf-tabular font-mono text-[13px] text-[#595959]">
                          {project.year}
                        </span>
                      )}
                      <span
                        aria-hidden="true"
                        className="text-[20px] text-[#0a0a0a] transition-all duration-400"
                        style={{
                          opacity: isHovered ? 1 : 0.45,
                          transform: isHovered ? "translate(3px, -3px)" : "translate(0, 0)",
                        }}
                      >
                        ↗
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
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
}: {
  project: ProjectItem;
  projects: ProjectItem[];
}) {
  const [copied, setCopied] = useState(false);
  const currentIndex = Math.max(0, projects.findIndex((p) => p.id === project.id));
  const nextProject = projects.length > 1 ? projects[(currentIndex + 1) % projects.length] : null;
  const verifiedCta = resolveVerifiedProjectCta(project.link);

  const copyCode = () => {
    if (!project.codeSnippet) return;
    navigator.clipboard?.writeText(project.codeSnippet.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const specItems = [
    { label: "ROLE", val: project.role },
    { label: "STACK", val: project.stack.slice(0, 3).join(", ") },
    { label: "ARCHITECTURE", val: project.architecture },
    { label: "YEAR", val: project.year },
    { label: "IMPACT", val: project.impact },
  ].filter((m) => Boolean(m.val));

  const hasResultSection = Boolean(
    project.result || project.metrics.length > 0 || (project.quote && project.quote.text)
  );
  const hasApproachSection = Boolean(project.approach || project.codeSnippet);

  const detailImageUrl = project.detailImageUrl || project.imageUrl;
  const galleryMedia = useMemo(() =>
    (project.media || []).filter((item) => item.url !== detailImageUrl),
  [project.media, detailImageUrl]);
  const viewerImages = [
    ...(detailImageUrl && !isVideoUrl(detailImageUrl) ? [{ url: detailImageUrl, alt: project.title }] : []),
    ...galleryMedia.filter((item) => item.url && item.media_type !== "video" && !isVideoUrl(item.url))
      .map((item, index) => ({ url: item.url, alt: item.caption || `${project.title} preview ${index + 1}`, caption: item.caption })),
  ];

  return (
    <article className="portfolio-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-[14px] font-medium text-[#525252] hover:text-[#0a0a0a] transition-colors no-underline"
      >
        <span aria-hidden="true">←</span>
        <span>All projects</span>
      </Link>

      {/* Hero Title */}
      <Reveal>
        <div className="mt-8">
          <h1 className="text-[50px] sm:text-[84px] xl:text-[112px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
            <SmartGuides wideHorizontal>{project.title}</SmartGuides>
          </h1>
          {project.tagline && (
            <p className="mt-7 max-w-[680px] text-[18px] sm:text-[21px] leading-[1.45] tracking-[-0.02em] text-[#525252]">
              {project.tagline}
            </p>
          )}
          {verifiedCta && (
            <div className="mt-7">
              <RadialLink
                href={verifiedCta.href}
                target="_blank"
                rel="noopener noreferrer"
                variant="solid"
              >
                <span>{verifiedCta.label}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </RadialLink>
            </div>
          )}
        </div>
      </Reveal>

      {/* Engineering Spec Strip */}
      {specItems.length > 0 && (
        <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 border-t border-[#0a0a0a]/10 pt-6">
          {specItems.map((meta) => (
            <div key={meta.label}>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#595959]">
                {meta.label}
              </p>
              <p className="mt-1.5 text-[14px] font-medium text-[#0a0a0a]">{meta.val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Hero Visual */}
      <Reveal>
        <div
          data-pf-select={`# Case Study / ${project.title}`}
          className="mt-12 aspect-[16/9] w-full overflow-hidden rounded-[20px] bg-[#ececec]"
        >
          {detailImageUrl && !isVideoUrl(detailImageUrl) ? (
            <ImageViewer images={viewerImages} index={0}><ProjectCoverMedia project={{ ...project, imageUrl: detailImageUrl }} /></ImageViewer>
          ) : <ProjectCoverMedia project={{ ...project, imageUrl: detailImageUrl }} />}
        </div>
      </Reveal>

      {/* Two-Column Engineering Breakdown */}
      <div className="mt-20 space-y-16">
        {project.overview && (
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[#0a0a0a]/10 pt-10">
              <div className="lg:col-span-4">
                <h2 className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#595959]">
                  Overview
                </h2>
              </div>
              <div className="lg:col-span-8">
                <p className="text-[24px] sm:text-[32px] font-medium leading-[1.24] tracking-[-0.03em] text-[#0a0a0a]">
                  {project.overview}
                </p>
              </div>
            </div>
          </Reveal>
        )}

        {project.challenge && (
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[#0a0a0a]/10 pt-10">
              <div className="lg:col-span-4">
                <h2 className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#595959]">
                  The Challenge
                </h2>
              </div>
              <div className="lg:col-span-8 max-w-[680px]">
                <p className="text-[16px] leading-[1.65] text-[#525252]">{project.challenge}</p>
              </div>
            </div>
          </Reveal>
        )}

        {hasApproachSection && (
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[#0a0a0a]/10 pt-10">
              <div className="lg:col-span-4">
                <h2 className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#595959]">
                  The Approach
                </h2>
              </div>
              <div className="lg:col-span-8">
                {project.approach && (
                  <p className="max-w-[680px] text-[16px] leading-[1.65] text-[#525252]">
                    {project.approach}
                  </p>
                )}

                {project.codeSnippet && (
                  <div
                    data-pf-select={`# Code / ${project.codeSnippet.filename}`}
                    className={`${project.approach ? "mt-8" : ""} overflow-hidden rounded-[16px] bg-[#0a0a0a] text-[#f4f4f4] border border-white/10`}
                  >
                    <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
                      <span className="font-mono text-[12px] text-[#b3b3b3]">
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
        )}

        {hasResultSection && (
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[#0a0a0a]/10 pt-10">
              <div className="lg:col-span-4">
                <h2 className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#595959]">
                  The Result
                </h2>
              </div>
              <div className="lg:col-span-8">
                {project.result && (
                  <p className="max-w-[680px] text-[16px] leading-[1.65] text-[#525252]">
                    {project.result}
                  </p>
                )}

                {project.metrics.length > 0 && (
                  <div
                    className={`${project.result ? "mt-10" : ""} grid grid-cols-1 sm:grid-cols-3 gap-5`}
                  >
                    {project.metrics.map((m, idx) => (
                      <div
                        key={`${m.label}-${idx}`}
                        className="rounded-[16px] bg-white p-6 border border-[#0a0a0a]/8"
                      >
                        <p className="pf-tabular text-[38px] font-semibold tracking-[-0.04em] text-[#0a0a0a]">
                          {m.value}
                        </p>
                        <p className="mt-1.5 text-[13px] text-[#525252]">{m.label}</p>
                      </div>
                    ))}
                  </div>
                )}

                {project.quote && project.quote.text && (
                  <blockquote
                    className={`${project.result || project.metrics.length > 0 ? "mt-10" : ""} rounded-[18px] bg-[#ececec] p-7`}
                  >
                    <p className="text-[20px] font-medium leading-[1.4] tracking-[-0.02em] text-[#0a0a0a]">
                      “{project.quote.text}”
                    </p>
                    {(project.quote.author || project.quote.role) && (
                      <footer className="mt-4 text-[13px] text-[#525252]">
                        {project.quote.author && (
                          <strong className="font-semibold text-[#0a0a0a]">
                            {project.quote.author}
                          </strong>
                        )}
                        {project.quote.author && project.quote.role ? ", " : ""}
                        {project.quote.role}
                      </footer>
                    )}
                  </blockquote>
                )}
              </div>
            </div>
          </Reveal>
        )}
      </div>

      {/* Project Media Gallery */}
      {galleryMedia.length > 0 && (
        <Reveal>
          <section className="mt-20 border-t border-[#0a0a0a]/10 pt-10">
            <h2 className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#595959] mb-8">
              Project Gallery
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {galleryMedia.map((item, idx) => (
                <figure key={item.id ?? `${item.url}-${idx}`}>
                  <div
                    data-pf-select={`# Media / ${String(idx + 1).padStart(2, "0")}`}
                    className="aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-[#ececec]"
                  >
                    {item.url && item.media_type !== "video" && !isVideoUrl(item.url) ? (
                      <ImageViewer images={viewerImages} index={viewerImages.findIndex((image) => image.url === item.url)}>
                        <GalleryMediaAsset item={item} fallbackAlt={`${project.title} preview ${idx + 1}`} />
                      </ImageViewer>
                    ) : <GalleryMediaAsset item={item} fallbackAlt={`${project.title} preview ${idx + 1}`} />}
                  </div>
                  {item.caption && (
                    <figcaption className="mt-3 text-[13px] text-[#525252]">
                      {item.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* Dark Next Project Banner */}
      {nextProject && (
        <Reveal>
          <Link
            href={getProjectHref(nextProject)}
            className="pf-next-card mt-24 flex cursor-pointer flex-col sm:flex-row items-start sm:items-center justify-between gap-8 overflow-hidden rounded-[24px] bg-[#0a0a0a] p-8 sm:p-12 no-underline"
          >
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#d6ff3f]">
                Next Project
              </span>
              <h2 className="pf-next-title mt-3 text-[44px] sm:text-[68px] font-semibold leading-none tracking-[-0.055em]">
                {nextProject.title}
              </h2>
              <p className="mt-4 text-[14px] text-[#b3b3b3]">
                {[nextProject.stack.join(", "), nextProject.year].filter(Boolean).join(", ")}
              </p>
            </div>

            <div className="pf-next-thumb h-[150px] w-full sm:w-[230px] shrink-0 overflow-hidden rounded-[16px] rotate-3 border border-white/15">
              <ProjectCoverMedia project={nextProject} />
            </div>
          </Link>
        </Reveal>
      )}

      <div className="mt-10 flex justify-center">
        <RadialLink variant="outline" href="/contact">
          Get in touch
        </RadialLink>
      </div>
    </article>
  );
}
