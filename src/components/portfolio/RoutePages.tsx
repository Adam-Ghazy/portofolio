"use client";

import React, { useCallback } from "react";
import { useRouter } from "next/navigation";
import type { JournalArticle, ProjectItem, PortfolioPage } from "./data";
import { getPageHref } from "./routes";
import { usePortfolioContext } from "./PortfolioDataProvider";
import { HomeView } from "./HomeView";
import { CaseStudyView, WorkView } from "./WorkViews";
import {
  AboutView,
  ContactView,
  JournalView,
  NoteDetailView,
  NotFound404View,
} from "./SecondaryViews";

function useRouteNavigation() {
  const router = useRouter();

  const onNavigate = useCallback(
    (page: PortfolioPage) => {
      router.push(getPageHref(page));
    },
    [router]
  );

  return { onNavigate };
}

export function HomeRoutePage() {
  const {
    profile,
    sectionCopy,
    projects,
    experiences,
    notes,
    coreStack,
    status,
    error,
  } = usePortfolioContext();
  const { onNavigate } = useRouteNavigation();

  return (
    <HomeView
      profile={profile}
      sectionCopy={sectionCopy}
      projects={projects}
      experiences={experiences}
      notes={notes}
      coreStack={coreStack}
      status={status}
      error={error}
      onNavigate={onNavigate}
    />
  );
}

export function ProjectsRoutePage() {
  const { projects, sectionCopy, status, error } = usePortfolioContext();

  return (
    <WorkView
      projects={projects}
      sectionCopy={sectionCopy}
      status={status}
      error={error}
    />
  );
}

export function ProjectDetailRoutePage({
  projectId,
  initialProject,
  serverError,
}: {
  projectId: string;
  initialProject?: ProjectItem | null;
  serverError?: string | null;
}) {
  const { projects, status, error } = usePortfolioContext();

  if (serverError || status === "error") {
    return (
      <section className="portfolio-container pt-12 pb-24">
        <div
          role="alert"
          className="rounded-[16px] border border-[#b42b2b]/25 bg-white px-6 py-5 text-[14px] text-[#8f2020]"
        >
          {serverError || error || "Failed to load project details."}
        </div>
      </section>
    );
  }

  const decodedId = decodeURIComponent(projectId);
  const project =
    initialProject ??
    projects.find((p) => p.id === decodedId || p.repoName === decodedId);

  if (!project && status === "loading") {
    return (
      <div className="portfolio-container pt-16 pb-24 min-h-[60vh]" aria-busy="true">
        <div className="h-5 w-28 rounded bg-[#e6e6e4] animate-pulse" />
        <div className="mt-8 h-16 w-2/3 rounded bg-[#e6e6e4] animate-pulse" />
        <div className="mt-6 h-6 w-1/2 rounded bg-[#e6e6e4] animate-pulse" />
      </div>
    );
  }

  if (!project) {
    return <NotFound404View projects={projects} />;
  }

  return <CaseStudyView project={project} projects={projects} />;
}

export function AboutRoutePage() {
  const {
    profile,
    sectionCopy,
    experiences,
    stats,
    services,
    toolkit,
    coreStack,
    faqs,
    status,
    error,
  } = usePortfolioContext();

  return (
    <AboutView
      profile={profile}
      sectionCopy={sectionCopy}
      experiences={experiences}
      stats={stats}
      services={services}
      toolkit={toolkit}
      coreStack={coreStack}
      faqs={faqs}
      status={status}
      error={error}
    />
  );
}

export function NotesRoutePage() {
  const { sectionCopy, notes, status, error } = usePortfolioContext();

  return (
    <JournalView
      sectionCopy={sectionCopy}
      notes={notes}
      status={status}
      error={error}
    />
  );
}

export function NoteDetailRoutePage({
  slug,
  initialNote,
  serverError,
}: {
  slug: string;
  initialNote?: JournalArticle | null;
  serverError?: string | null;
}) {
  const { notes, projects, status, error } = usePortfolioContext();

  if (serverError || status === "error") {
    return (
      <section className="portfolio-container pt-12 pb-24">
        <div
          role="alert"
          className="rounded-[16px] border border-[#b42b2b]/25 bg-white px-6 py-5 text-[14px] text-[#8f2020]"
        >
          {serverError || error || "Failed to load engineering note."}
        </div>
      </section>
    );
  }

  const decodedSlug = decodeURIComponent(slug);
  const note =
    initialNote ??
    notes.find((n) => n.slug === decodedSlug || n.id === decodedSlug);

  if (!note && status === "loading") {
    return (
      <div className="portfolio-container pt-16 pb-24 min-h-[60vh]" aria-busy="true">
        <div className="h-5 w-24 rounded bg-[#e6e6e4] animate-pulse" />
        <div className="mt-8 h-14 w-3/4 rounded bg-[#e6e6e4] animate-pulse" />
        <div className="mt-6 h-6 w-1/2 rounded bg-[#e6e6e4] animate-pulse" />
      </div>
    );
  }

  if (!note) {
    return <NotFound404View projects={projects} />;
  }

  return <NoteDetailView note={note} notes={notes} />;
}

export function ContactRoutePage() {
  const { profile, sectionCopy, faqs } = usePortfolioContext();

  return (
    <ContactView
      profile={profile}
      sectionCopy={sectionCopy}
      faqs={faqs}
    />
  );
}

export function NotFoundRoutePage() {
  const { projects } = usePortfolioContext();

  return <NotFound404View projects={projects} />;
}
