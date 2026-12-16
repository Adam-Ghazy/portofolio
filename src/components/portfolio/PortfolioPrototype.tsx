"use client";

import React, { useCallback, useState } from "react";
import type { JournalArticle, ProjectItem, PortfolioPage } from "./data";
import {
  FigmaSelectionOverlay,
  FloatingTopHeader,
  RadialButton,
  SmartGuides,
} from "./Primitives";
import { HomeView } from "./HomeView";
import { CaseStudyView, WorkView } from "./WorkViews";
import {
  AboutView,
  ContactView,
  JournalView,
  NoteDetailView,
  NotFound404View,
  useWibTime,
} from "./SecondaryViews";
import { usePortfolioData } from "./usePortfolioData";

export function PortfolioPrototype() {
  const {
    profile,
    sectionCopy,
    projects,
    services,
    processSteps,
    notes,
    faqs,
    experiences,
    stats,
    coreStack,
    toolkit,
  } = usePortfolioData();

  const [page, setPage] = useState<PortfolioPage>("home");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedNoteSlug, setSelectedNoteSlug] = useState<string | null>(null);
  const wibTime = useWibTime();

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) || projects[0];
  const activeNote =
    notes.find((n) => n.slug === selectedNoteSlug || n.id === selectedNoteSlug) ||
    notes[0];

  const navigate = useCallback((next: PortfolioPage) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openProject = useCallback((project: ProjectItem) => {
    setSelectedProjectId(project.id);
    setPage("case-study");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openNote = useCallback((note: JournalArticle) => {
    setSelectedNoteSlug(note.slug || note.id);
    setPage("note");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="portfolio-root">
      {/* Global Live Selection Box */}
      <FigmaSelectionOverlay />

      {/* Top Floating Pill Header */}
      <FloatingTopHeader
        activePage={page}
        onNavigate={navigate}
        brandName={profile.brandName}
      />

      {/* Main Dynamic View */}
      <main>
        {page === "home" && (
          <HomeView
            profile={profile}
            sectionCopy={sectionCopy}
            projects={projects}
            experiences={experiences}
            services={services}
            processSteps={processSteps}
            notes={notes}
            coreStack={coreStack}
            onNavigate={navigate}
            onOpenProject={openProject}
            onOpenNote={openNote}
          />
        )}
        {page === "work" && (
          <WorkView
            projects={projects}
            sectionCopy={sectionCopy}
            onOpenProject={openProject}
          />
        )}
        {page === "case-study" && activeProject && (
          <CaseStudyView
            project={activeProject}
            projects={projects}
            onNavigate={navigate}
            onOpenProject={openProject}
          />
        )}
        {page === "about" && (
          <AboutView
            profile={profile}
            sectionCopy={sectionCopy}
            experiences={experiences}
            stats={stats}
            toolkit={toolkit}
            coreStack={coreStack}
            faqs={faqs}
            onNavigate={navigate}
          />
        )}
        {page === "journal" && (
          <JournalView
            sectionCopy={sectionCopy}
            notes={notes}
            onOpenNote={openNote}
          />
        )}
        {page === "note" && activeNote && (
          <NoteDetailView
            note={activeNote}
            notes={notes}
            onBack={() => navigate("journal")}
            onOpenNote={openNote}
          />
        )}
        {page === "contact" && (
          <ContactView
            profile={profile}
            sectionCopy={sectionCopy}
            faqs={faqs}
          />
        )}
        {page === "404" && (
          <NotFound404View projects={projects} onNavigate={navigate} />
        )}
      </main>

      {/* Global Dark Rounded CTA + Footer Island */}
      {page !== "404" && (
        <footer className="w-full px-3 sm:px-4 pb-4 pt-6 lg:pt-8">
          <div className="overflow-hidden rounded-[24px] bg-[#0a0a0a] pt-14 pb-6 sm:pt-20 text-[#f4f4f4]">
            <div className="mx-auto max-w-[1680px] px-6 sm:px-12 lg:px-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Left CTA */}
                <div className="lg:col-span-7">
                  <h2 className="text-[42px] sm:text-[62px] xl:text-[74px] font-semibold leading-[1] tracking-[-0.055em] sm:whitespace-nowrap">
                    <SmartGuides wideHorizontal>{sectionCopy.footerTitle}</SmartGuides>
                  </h2>
                  <p className="mt-6 max-w-[460px] text-[15px] leading-[1.6] text-[#9a9a9a]">
                    {sectionCopy.footerSubtitle}
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <RadialButton variant="lime" onClick={() => navigate("contact")}>
                      Start a build
                    </RadialButton>
                    <RadialButton
                      variant="dark-outline"
                      onClick={() => {
                        window.location.href = `mailto:${profile.email}`;
                      }}
                    >
                      {profile.email}
                    </RadialButton>
                  </div>
                </div>

                {/* Right 3 Navigation Columns */}
                <div className="lg:col-span-5 grid grid-cols-3 gap-6 text-[14px]">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6e6e6e]">
                      Pages
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      {(
                        [
                          ["Home", "home"],
                          ["Projects", "work"],
                          ["About", "about"],
                          ["Notes", "journal"],
                        ] as [string, PortfolioPage][]
                      ).map(([label, target]) => (
                        <li key={label}>
                          <button
                            type="button"
                            onClick={() => navigate(target)}
                            className="cursor-pointer text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                          >
                            {label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6e6e6e]">
                      Info
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      <li>
                        <button
                          type="button"
                          onClick={() => navigate("contact")}
                          className="cursor-pointer text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                        >
                          Contact
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => navigate("404")}
                          className="cursor-pointer text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                        >
                          404
                        </button>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6e6e6e]">
                      Social
                    </p>
                    <ul className="mt-4 space-y-2.5 text-[#d8d8d8]">
                      <li>
                        <a
                          href={profile.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#d6ff3f] transition-colors"
                        >
                          GitHub
                        </a>
                      </li>
                      <li>
                        <a
                          href={profile.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#d6ff3f] transition-colors"
                        >
                          LinkedIn
                        </a>
                      </li>
                      <li>
                        <a
                          href={`mailto:${profile.email}`}
                          className="hover:text-[#d6ff3f] transition-colors"
                        >
                          Email
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Utility Row */}
              <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-[#8a8a8a]">
                <span>© 2026 {profile.fullName}</span>
                <span className="pf-tabular">
                  {wibTime} in {profile.location.split(",")[0]}
                </span>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="cursor-pointer text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                >
                  Back to top ↑
                </button>
              </div>
            </div>

            {/* Edge-to-edge Charcoal Watermark */}
            <div className="mt-6 select-none overflow-hidden px-4 text-center">
              <p className="text-[15.5vw] xl:text-[220px] font-semibold leading-[0.82] tracking-[-0.06em] text-[#1c1c1c]">
                {profile.fullName.split(" ").slice(0, 2).join(" ")}
              </p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
