"use client";

import React, { useCallback } from "react";
import { useRouter } from "next/navigation";
import type { JournalArticle, ProjectItem, PortfolioPage } from "./data";
import { getNoteHref, getPageHref, getProjectHref } from "./routes";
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

  const onNavigateHref = useCallback(
    (href: string) => {
      router.push(href);
    },
    [router]
  );

  const onOpenProject = useCallback(
    (project: ProjectItem) => {
      router.push(getProjectHref(project));
    },
    [router]
  );

  const onOpenNote = useCallback(
    (note: JournalArticle) => {
      router.push(getNoteHref(note));
    },
    [router]
  );

  return { onNavigate, onNavigateHref, onOpenProject, onOpenNote };
}

export function HomeRoutePage() {
  const {
    profile,
    sectionCopy,
    projects,
    experiences,
    services,
    processSteps,
    notes,
    coreStack,
  } = usePortfolioContext();
  const { onNavigate, onNavigateHref, onOpenProject, onOpenNote } = useRouteNavigation();

  return (
    <HomeView
      profile={profile}
      sectionCopy={sectionCopy}
      projects={projects}
      experiences={experiences}
      services={services}
      processSteps={processSteps}
      notes={notes}
      coreStack={coreStack}
      onNavigate={onNavigate}
      onNavigateHref={onNavigateHref}
      onOpenProject={onOpenProject}
      onOpenNote={onOpenNote}
    />
  );
}

export function ProjectsRoutePage() {
  const { projects, sectionCopy } = usePortfolioContext();
  const { onOpenProject } = useRouteNavigation();

  return (
    <WorkView
      projects={projects}
      sectionCopy={sectionCopy}
      onOpenProject={onOpenProject}
    />
  );
}

export function ProjectDetailRoutePage({ projectId }: { projectId: string }) {
  const { projects, isLoaded } = usePortfolioContext();
  const { onNavigate, onOpenProject } = useRouteNavigation();

  const decodedId = decodeURIComponent(projectId);
  const project = projects.find(
    (p) => p.id === decodedId || p.repoName === decodedId
  );

  if (!project && !isLoaded) {
    return (
      <div className="portfolio-container pt-16 pb-24 min-h-[60vh]">
        <div className="h-5 w-28 rounded bg-[#e6e6e4] animate-pulse" />
        <div className="mt-8 h-16 w-2/3 rounded bg-[#e6e6e4] animate-pulse" />
        <div className="mt-6 h-6 w-1/2 rounded bg-[#e6e6e4] animate-pulse" />
      </div>
    );
  }

  if (!project) {
    return <NotFound404View projects={projects} onNavigate={onNavigate} />;
  }

  return (
    <CaseStudyView
      project={project}
      projects={projects}
      onNavigate={onNavigate}
      onOpenProject={onOpenProject}
    />
  );
}

export function AboutRoutePage() {
  const {
    profile,
    sectionCopy,
    experiences,
    stats,
    toolkit,
    coreStack,
    faqs,
  } = usePortfolioContext();
  const { onNavigate } = useRouteNavigation();

  return (
    <AboutView
      profile={profile}
      sectionCopy={sectionCopy}
      experiences={experiences}
      stats={stats}
      toolkit={toolkit}
      coreStack={coreStack}
      faqs={faqs}
      onNavigate={onNavigate}
    />
  );
}

export function NotesRoutePage() {
  const { sectionCopy, notes } = usePortfolioContext();
  const { onOpenNote } = useRouteNavigation();

  return (
    <JournalView
      sectionCopy={sectionCopy}
      notes={notes}
      onOpenNote={onOpenNote}
    />
  );
}

export function NoteDetailRoutePage({ slug }: { slug: string }) {
  const { notes, projects, isLoaded } = usePortfolioContext();
  const { onNavigate, onOpenNote } = useRouteNavigation();

  const decodedSlug = decodeURIComponent(slug);
  const note = notes.find(
    (n) => n.slug === decodedSlug || n.id === decodedSlug
  );

  if (!note && !isLoaded) {
    return (
      <div className="portfolio-container pt-16 pb-24 min-h-[60vh]">
        <div className="h-5 w-24 rounded bg-[#e6e6e4] animate-pulse" />
        <div className="mt-8 h-14 w-3/4 rounded bg-[#e6e6e4] animate-pulse" />
        <div className="mt-6 h-6 w-1/2 rounded bg-[#e6e6e4] animate-pulse" />
      </div>
    );
  }

  if (!note) {
    return <NotFound404View projects={projects} onNavigate={onNavigate} />;
  }

  return (
    <NoteDetailView
      note={note}
      notes={notes}
      onBack={() => onNavigate("journal")}
      onOpenNote={onOpenNote}
    />
  );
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
  const { onNavigate } = useRouteNavigation();

  return <NotFound404View projects={projects} onNavigate={onNavigate} />;
}
